import { ImportFault } from "../../fault/ImportFault";
import { validNodeIndex } from "./validNodeIndex";

/**
 * Admit an optional or required index into an already declared inventory.
 */
export function integerIndex(
  value: unknown,
  length: number,
  path: string,
  required: boolean = false,
): void {
  if (value === undefined && required === false) return;
  if (validNodeIndex(value, length) === false)
    throw new ImportFault(
      path,
      value === undefined
        ? "The index is missing."
        : `The index ${JSON.stringify(value)} names none of the ${length} entries.`,
    );
}
