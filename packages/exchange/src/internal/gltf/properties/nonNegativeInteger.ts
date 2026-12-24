import { ImportFault } from "../../fault/ImportFault";

/**
 * Require a safe nonnegative glTF byte offset.
 */
export function nonNegativeInteger(value: unknown, path: string): void {
  if (
    typeof value !== "number" ||
    Number.isSafeInteger(value) === false ||
    value < 0
  )
    throw new ImportFault(
      path,
      `${JSON.stringify(value)} is no whole number from 0 on.`,
    );
}
