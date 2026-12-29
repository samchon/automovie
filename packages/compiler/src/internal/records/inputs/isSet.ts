import type { IBrands } from "./IBrands";
import { slotKind } from "./slotKind";

/** Whether a value is a `Set`, also one of another realm. */
export function isSet(value: object, brands?: IBrands): boolean {
  if (brands) return brands.isSet(value);
  return slotKind(value) === "set";
}
