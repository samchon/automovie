import type { IRoot } from "./IRoot";
import type { measureEdit } from "./measureEdit";

/**
 * Compare two snapshots after their field contents have matched. The two
 * records at a path can have equal data and different source positions.
 * Map entries stand in the canonical order used by the position digest.
 */
export function samePositions(before: IRoot, after: IRoot, meter?: ReturnType<typeof measureEdit>): boolean {
  if (before === after) return true;
  if (before.locations.size !== after.locations.size) return false;
  if (before.orders?.size !== after.orders?.size) return false;
  let left: number = before.locations.size + (before.orders?.size ?? 0);
  if (!left) return true;
  // Only a subtree without locations can occur more than once. A shared
  // subtree on one side need not be shared on the other.
  const priorBare = new Set<object>();
  const nextBare = new Set<object>();
  return equal(before.node.data, after.node.data) && left === 0;

  function equal(a: unknown, b: unknown): boolean {
    meter?.debit("operations");
    meter?.debit("traversed", 16);
    if (!left || a === null || typeof a !== "object" || ArrayBuffer.isView(a) || a instanceof ArrayBuffer)
      return true;
    if (b === null || typeof b !== "object") return false;
    if (priorBare.has(a) && nextBare.has(b)) return true;
    const count: number = left;
    const previous = before.orders?.get(a);
    const current = after.orders?.get(b);
    if (previous || current) {
      if (!previous || !current || previous.size !== current.size) return false;
      for (const [key, ordinal] of previous) {
        meter?.debit("dependencies");
        if (current.get(key) !== ordinal) return false;
      }
      if (--left === 0) return true;
    }
    const first = before.locations.get(a);
    const second = after.locations.get(b);
    if (first !== undefined || second !== undefined) {
      if (!first || !second || first.file !== second.file ||
          first.line !== second.line || first.column !== second.column) return false;
      if (--left === 0) return true;
    }
    if (a instanceof Map) {
      if (!(b instanceof Map)) return false;
      const values = b.values();
      for (const value of a.values()) {
        if (!equal(value, values.next().value)) return false;
        if (!left) return true;
      }
    } else if (Array.isArray(a)) {
      if (!Array.isArray(b)) return false;
      for (let i = 0; i < a.length && left; ++i)
        if (!equal(a[i], b[i])) return false;
    } else {
      const prior = a as Readonly<Record<string, unknown>>;
      const next = b as Readonly<Record<string, unknown>>;
      for (const key of Object.keys(prior)) {
        if (!equal(prior[key], next[key])) return false;
        if (!left) return true;
      }
    }
    if (left === count) {
      priorBare.add(a);
      nextBare.add(b);
    }
    return true;
  }
}
