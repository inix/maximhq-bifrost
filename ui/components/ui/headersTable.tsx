"use client";

import { Button } from "@/components/ui/button";
import { EnvVarInput } from "@/components/ui/envVarInput";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EnvVar } from "@/lib/types/mcp";
import { Trash } from "lucide-react";

// Support both plain string values and EnvVar objects
type HeaderValue = string | EnvVar;

interface HeadersTableProps<T extends HeaderValue> {
	value: Record<string, T>;
	onChange: (value: Record<string, T>) => void;
	keyPlaceholder?: string;
	valuePlaceholder?: string;
	label?: string;
	disabled?: boolean;
}

// Empty EnvVar for new rows
const emptyEnvVar: EnvVar = { value: "", env_var: "", from_env: false };

// Helper to check if a value is an EnvVar object
const isEnvVar = (val: HeaderValue): val is EnvVar => {
	return typeof val === "object" && val !== null && "value" in val;
};

// Helper to get display value from HeaderValue
const getDisplayValue = (val: HeaderValue): string => {
	if (isEnvVar(val)) {
		return val.value || "";
	}
	return val;
};


// Helper to check if a HeaderValue is empty
const isValueEmpty = (val: HeaderValue): boolean => {
	if (isEnvVar(val)) {
		return !val.value && !val.env_var;
	}
	return !val;
};

export function HeadersTable<T extends HeaderValue>({
	value,
	onChange,
	keyPlaceholder = "Header name",
	valuePlaceholder = "Header value",
	label = "Headers",
	disabled = false,
}: HeadersTableProps<T>) {
	// Detect if we're working with EnvVar or plain strings based on existing values
	const isEnvVarMode = Object.values(value || {}).some((v) => isEnvVar(v));

	// Get the empty value based on mode
	const getEmptyValue = (): T => {
		if (isEnvVarMode) {
			return emptyEnvVar as T;
		}
		return "" as T;
	};

	// Convert headers object to array format for table display
	// Filter out any empty string keys from stored headers
	const headerEntries = Object.entries(value || {}).filter(([key]) => key !== "");
	// Always show at least one empty row at the bottom
	const rows: [string, T][] = [...headerEntries, ["", getEmptyValue()]];

	const handleKeyChange = (oldKey: string, newKey: string, currentValue: T, rowIndex: number) => {
		const newHeaders = { ...value };

		// Remove old key if it exists and is not empty
		if (oldKey !== "" && oldKey in newHeaders) {
			delete newHeaders[oldKey];
		}

		// Only add new entry if key is not empty
		if (newKey !== "") {
			newHeaders[newKey] = currentValue;
		}

		// Clean up any empty string keys
		delete newHeaders[""];

		onChange(newHeaders);
	};

	const handleValueChange = (currentKey: string, newValue: string | EnvVar, rowIndex: number) => {
		const newHeaders = { ...value };

		// Only update if key is not empty
		if (currentKey !== "") {
			if (isEnvVarMode) {
				// If newValue is already an EnvVar, use it directly
				if (typeof newValue === "object") {
					newHeaders[currentKey] = newValue as T;
				} else {
					// When user types, create a new EnvVar with the typed value
					newHeaders[currentKey] = { value: newValue, env_var: "", from_env: false } as T;
				}
			} else {
				newHeaders[currentKey] = (typeof newValue === "string" ? newValue : newValue.value) as T;
			}
		}

		// Clean up any empty string keys
		delete newHeaders[""];

		onChange(newHeaders);
	};

	const handleDelete = (key: string) => {
		const newHeaders = { ...value };
		delete newHeaders[key];
		onChange(newHeaders);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIndex: number, column: "key" | "value") => {
		if (e.key === "Tab" && !e.shiftKey) {
			if (column === "key") {
				e.preventDefault();
				const valueInput = document.querySelector(`input[data-row="${rowIndex}"][data-column="value"]`) as HTMLInputElement;
				valueInput?.focus();
			}
		}
	};

	return (
		<div className="w-full">
			{label && (
				<label className="mb-2 block text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
					{label}
				</label>
			)}
			<div className="rounded-md border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="px-4 py-2">Name</TableHead>
							<TableHead className="px-4 py-2">Value</TableHead>
							<TableHead className="w-12 px-4 py-2">
								<span className="sr-only">Actions</span>
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map(([key, headerValue], index) => {
							const useEnvVarInput = isEnvVar(headerValue);

							return (
								<TableRow key={index} className="border-b last:border-0">
									<TableCell className="p-2">
										<Input
											placeholder={keyPlaceholder}
											value={key}
											data-row={index}
											data-column="key"
											onChange={(e) => handleKeyChange(key, e.target.value, headerValue, index)}
											onKeyDown={(e) => handleKeyDown(e, index, "key")}
											className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
											disabled={disabled}
										/>
									</TableCell>
									<TableCell className="p-2">
										{useEnvVarInput ? (
											<EnvVarInput
												placeholder={valuePlaceholder}
												value={headerValue as EnvVar}
												data-row={index}
												data-column="value"
												onChange={(envVar) => handleValueChange(key, envVar, index)}
												className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
												disabled={disabled}
											/>
										) : (
											<Input
												placeholder={valuePlaceholder}
												value={getDisplayValue(headerValue)}
												data-row={index}
												data-column="value"
												onChange={(e) => handleValueChange(key, e.target.value, index)}
												onKeyDown={(e) => handleKeyDown(e, index, "value")}
												className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
												disabled={disabled}
											/>
										)}
									</TableCell>
									<TableCell className="p-2">
										{(key !== "" || !isValueEmpty(headerValue)) && !disabled && (
											<Button type="button" variant="ghost" size="icon" onClick={() => handleDelete(key)} className="h-8 w-8">
												<Trash className="h-4 w-4" />
											</Button>
										)}
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
