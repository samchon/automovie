import { comparePairs } from "../comparePairs";
import { equalBinaries } from "../equalBinaries";
import { isDetached } from "./isDetached";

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
): boolean {
  if (Object.is(a, b)) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  return equal(a, b, () => isSame(a, b, equal));
}

function isSame(
  a: object,
  b: object,
  equal: ReturnType<typeof comparePairs>,
): boolean {
  // snapshotRoot gives every kind its local prototype. Only raw inputs can disguise a collection.
  const prototype: unknown = Object.getPrototypeOf(a);
  if (prototype !== Object.getPrototypeOf(b)) return false;
  // A transferred field may still carry the digest of its former bytes.
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b))
    return !isDetached(a.buffer) && !isDetached(b.buffer) && equalBinaries(a, b);
  if (prototype === ArrayBuffer.prototype && a instanceof ArrayBuffer && b instanceof ArrayBuffer)
    return !isDetached(a) && !isDetached(b) && equalBinaries(a, b);
  if (prototype === Map.prototype && a instanceof Map && b instanceof Map)
    return a.size === b.size && isSameMap(a, b, equal);
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i: number = 0; i < a.length; ++i) {
      const hasA: boolean = Object.hasOwn(a, i);
      if (hasA !== Object.hasOwn(b, i)) return false;
      if (hasA && !samePlainValue(a[i], b[i], equal))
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
      samePlainValue(recA[key], recB[key], equal),
  );
}

function isSameMap(
  a: Map<unknown, unknown>,
  b: Map<unknown, unknown>,
  equal: ReturnType<typeof comparePairs>,
): boolean {
  const [itA, itB] = [ENTRIES.call(a), ENTRIES.call(b)];
  for (;;) {
    const [one, two] = [itA.next(), itB.next()];
    if (one.done || two.done) return one.done === two.done;
    if (
      !samePlainValue(one.value[0], two.value[0], equal) ||
      !samePlainValue(one.value[1], two.value[1], equal)
    )
      return false;
  }
}

const ENTRIES: (
  this: Map<unknown, unknown>,
) => IterableIterator<[unknown, unknown]> = Map.prototype.entries;
