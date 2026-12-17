import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * A code-unit-sorted copy of one collection, keyed by one string field.
 */
export function sortedBy<T>(
  items: readonly T[],
  key: (item: T) => string,
): T[] {
  return [...items].sort((left: T, right: T): number =>
    compareCodeUnits(key(left), key(right)),
  );
}
