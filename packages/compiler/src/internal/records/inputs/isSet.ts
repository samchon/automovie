import type { IBrands } from "./IBrands";

/** Whether a value is a `Set`, also one of another realm. */
export function isSet(value: object, brands?: IBrands): boolean {
  if (brands) return brands.isSet(value);
  try {
    SIZE.call(value);
    return true;
  } catch {
    return false;
  }
}

const SIZE: () => number = Object.getOwnPropertyDescriptor(
  Set.prototype,
  "size",
)!.get!;
