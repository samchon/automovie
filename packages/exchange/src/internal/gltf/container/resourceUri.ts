import { ImportFault } from "../../fault/ImportFault";

/** Reads a declared URI, of sidecar or inline data. */
export function resourceUri(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0)
    throw new ImportFault(path, "It must be a non-empty URI string.");
  return value;
}
