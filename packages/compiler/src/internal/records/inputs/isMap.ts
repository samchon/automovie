import type { IBrands } from "./IBrands";

/** Whether a value is a `Map`, also one of another realm. */
export function isMap(
  value: object,
  brands?: IBrands,
): value is Map<unknown, unknown> {
  if (brands) return brands.isMap(value);
  try {
    SIZE.call(value);
    return true;
  } catch {
    return false;
  }
}

const SIZE: () => number = Object.getOwnPropertyDescriptor(
  Map.prototype,
  "size",
)!.get!;
