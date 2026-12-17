import { same } from "../clearance/human-arm-seed/same";

/** Compare plain solver records once per shared node, preserving aliasing. */
export function sameArmTrial(snapshot: unknown, current: unknown): boolean {
  const left = new Map<object, object>();
  const right = new Map<object, object>();
  function visit(a: unknown, b: unknown): boolean {
    if (
      a === null ||
      b === null ||
      typeof a !== "object" ||
      typeof b !== "object"
    )
      return Object.is(a, b);
    if (left.has(a) || right.has(b))
      return left.get(a) === b &&
      right.get(b) === a;
    const prototype = Object.getPrototypeOf(a);
    if (prototype !== Object.getPrototypeOf(b)) return false;
    left.set(a, b);
    right.set(b, a);
    if (ArrayBuffer.isView(a)) return !(a instanceof DataView) && same(a, b);
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || a.length !== b.length) return false;
    } else if (prototype !== Object.prototype) return false;
    const keys = Object.keys(a);
    const other = Object.keys(b);
    if (keys.length !== other.length) return false;
    for (const [i, key] of keys.entries())
      if (key !== other[i] || !visit(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      )) return false;
    return true;
  }
  return visit(snapshot, current);
}
