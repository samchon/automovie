import type { IBrands } from "./IBrands";
import { slotKind } from "./slotKind";

/** Whether a value is a `Map`, also one of another realm. */
export function isMap(
  value: object,
  brands?: IBrands,
): value is Map<unknown, unknown> {
  if (brands) return brands.isMap(value);
  return slotKind(value) === "map";
}
