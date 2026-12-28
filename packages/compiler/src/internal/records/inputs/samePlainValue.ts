import { comparePairs } from "../comparePairs";
import { equalBinaries } from "../equalBinaries";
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
 * @param brands Optional host-supplied non-throwing brand checks for raw inputs.
 * @param canonical True only when both inputs are canonical `snapshotRoot` outputs
 *   with local-realm prototypes, skipping raw brand classification.
 */
export function samePlainValue(
  a: unknown,
  b: unknown,
  equal: ReturnType<typeof comparePairs> = comparePairs(),
  brands?: IBrands,
  canonical: boolean = false,
): boolean {
  if (Object.is(a, b)) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  return equal(a, b, () => isSame(a, b, equal, brands, canonical));
}

function isSame(
  a: object,
  b: object,
  equal: ReturnType<typeof comparePairs>,
  brands: IBrands | undefined,
  canonical: boolean,
): boolean {
  if (canonical) {
    if (
      ArrayBuffer.isView(a) ||
      ArrayBuffer.isView(b) ||
      a instanceof ArrayBuffer ||
      b instanceof ArrayBuffer
    ) {
      if (
        !(ArrayBuffer.isView(a) || a instanceof ArrayBuffer) ||
        !(ArrayBuffer.isView(b) || b instanceof ArrayBuffer)
      )
        return false;
      return equalBinaries(a, b);
    }
    if (a instanceof Map || b instanceof Map) {
      if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size)
        return false;
      return isSameMap(a, b, equal, undefined, true);
    }
  } else if (!isPlainShape(a, brands) || !isPlainShape(b, brands)) {
    // Nearly every pair is two lists or two records, so their shape is asked once for all brands.
    const binary: boolean | null = sameBinary(a, b, brands);
    if (binary !== null) return binary;
    if (isMap(a, brands))
      return isMap(b, brands) && isSameMap(a, b, equal, brands, false);
    if (isMap(b, brands)) return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i: number = 0; i < a.length; ++i) {
      const hasA: boolean = Object.hasOwn(a, i);
      if (hasA !== Object.hasOwn(b, i)) return false;
      if (hasA && !samePlainValue(a[i], b[i], equal, brands, canonical))
        return false;
    }
    return true;
  }
  const keysA: readonly string[] = Object.keys(a);
  if (keysA.length !== Object.keys(b).length) return false;
  const recA = a as Readonly<Record<string, unknown>>;
  const recB = b as Readonly<Record<string, unknown>>;
  return keysA.every(
    (key) =>
      Object.hasOwn(recB, key) &&
      samePlainValue(recA[key], recB[key], equal, brands, canonical),
  );
}

function isSameMap(
  a: Map<unknown, unknown>,
  b: Map<unknown, unknown>,
  equal: ReturnType<typeof comparePairs>,
  brands: IBrands | undefined,
  canonical: boolean,
): boolean {
  const [itA, itB] = [ENTRIES.call(a), ENTRIES.call(b)];
  for (;;) {
    const [one, two] = [itA.next(), itB.next()];
    if (one.done || two.done) return one.done === two.done;
    if (
      !samePlainValue(one.value[0], two.value[0], equal, brands, canonical) ||
      !samePlainValue(one.value[1], two.value[1], equal, brands, canonical)
    )
      return false;
  }
}

const ENTRIES: (
  this: Map<unknown, unknown>,
) => IterableIterator<[unknown, unknown]> = Map.prototype.entries;
