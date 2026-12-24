import { ImportFault } from "../../fault/ImportFault";

/**
 * Require a positive safe-integer glTF count or declared byte length.
 */
export function positiveInteger(value: unknown, path: string): void {
  if (
    typeof value !== "number" ||
    Number.isSafeInteger(value) === false ||
    value <= 0
  )
    throw new ImportFault(
      path,
      `${JSON.stringify(value)} is no whole number from 1 on.`,
    );
}
