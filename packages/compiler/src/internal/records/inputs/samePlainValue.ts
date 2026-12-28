import { comparePairs } from "../comparePairs";
import type { IBrands } from "./IBrands";
import { isMap } from "./isMap";
import { isPlainShape } from "./isPlainShape";
import { sameBinary } from "./sameBinary";

/**
 * Exact structural equality over canonical plain compiler values.
 *
 * Preserves `-0` vs `+0`, `NaN` equality, exact binary view constructor and
 * byte equality, exact map key/value order, and sparse array holes.
 *
 * @param equal Pairs that were found equal already, each compared once wherever they stand.
 */
export function samePlainValue(
  a: unknown,
  b: unknown,
  equal: ReturnType<typeof comparePairs> = comparePairs(),
  brands?: IBrands,
): boolean {
  if (Object.is(a, b)) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  return equal(a, b, () => isSame(a, b, equal, brands));
}

function isSame(
  a: object,
  b: object,
  equal: ReturnType<typeof comparePairs>,
  brands?: IBrands,
): boolean {
  // Nearly every pair is two lists or two records, so their shape is asked once for all brands.
  if (!isPlainShape(a, brands) || !isPlainShape(b, brands)) {
    const binary: boolean | null = sameBinary(a, b, brands);
    if (binary !== null) return binary;
    if (isMap(a, brands) || isMap(b, brands)) return isSameMap(a, b, equal, brands);
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i: number = 0; i < a.length; ++i) {
      const hasA: boolean = Object.hasOwn(a, i);
      if (hasA !== Object.hasOwn(b, i)) return false;
      if (hasA && !samePlainValue(a[i], b[i], equal, brands)) return false;
    }
    return true;
  }
  const keysA: readonly string[] = Object.keys(a);
  if (keysA.length !== Object.keys(b).length) return false;
  const recA = a as Readonly<Record<string, unknown>>;
  const recB = b as Readonly<Record<string, unknown>>;
  return keysA.every(
    (key) => Object.hasOwn(recB, key) && samePlainValue(recA[key], recB[key], equal, brands),
  );
}

function isSameMap(
  a: object,
  b: object,
  equal: ReturnType<typeof comparePairs>,
  brands?: IBrands,
): boolean {
  if (!isMap(a, brands) || !isMap(b, brands)) return false;
  const [itA, itB] = [ENTRIES.call(a), ENTRIES.call(b)];
  for (;;) {
    const [one, two] = [itA.next(), itB.next()];
    if (one.done || two.done) return one.done === two.done;
    if (
      !samePlainValue(one.value[0], two.value[0], equal, brands) ||
      !samePlainValue(one.value[1], two.value[1], equal, brands)
    )
      return false;
  }
}

const ENTRIES: (
  this: Map<unknown, unknown>,
) => IterableIterator<[unknown, unknown]> = Map.prototype.entries;
