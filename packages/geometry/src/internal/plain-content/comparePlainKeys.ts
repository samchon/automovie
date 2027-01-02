import { compareDoubles } from "../scalar-arithmetic/compareDoubles";

/** Order map keys by value, then distinguish holes from explicit undefined in otherwise equal paths. */
export function comparePlainKeys(left: unknown, right: unknown): number {
  return compare(left, right);
}

/** Keep slot presence secondary to every value and length, including those of enclosing paths. */
function compare(left: unknown, right: unknown, pending?: IPresence): number {
  if (Object.is(left, right)) return 0;
  if (typeof left === "number" && typeof right === "number")
    return compareDoubles(left, right);
  if (typeof left === "string" && typeof right === "string")
    return left < right ? -1 : 1;
  if (Array.isArray(left) && Array.isArray(right)) {
    const presence: IPresence = pending ?? {};
    for (let i: number = 0; i < Math.min(left.length, right.length); ++i) {
      const a: unknown = left[i];
      const b: unknown = right[i];
      if (a === undefined && b === undefined) {
        // Defer descriptor reads until the primary order ties. Keep a sparse gap as one run.
        const last = presence.runs?.at(-1);
        if (last && last.left === left && last.right === right && last.end === i)
          ++last.end;
        else (presence.runs ??= []).push({ left, right, start: i, end: i + 1 });
        continue;
      }
      const order: number = compare(a, b, presence);
      if (order !== 0) return order;
    }
    const length = left.length - right.length;
    if (length !== 0 || pending || !presence.runs) return length;
    for (const run of presence.runs)
      for (let i = run.start; i < run.end; ++i) {
        const own = Object.hasOwn(run.left, i);
        if (own !== Object.hasOwn(run.right, i)) return own ? 1 : -1;
      }
    return 0;
  }
  if (typeof left !== typeof right) return typeof left < typeof right ? -1 : 1;
  if (typeof left === "boolean") return left ? 1 : -1;
  if (typeof left === "bigint" && typeof right === "bigint")
    return left < right ? -1 : 1;
  if (left === null || right === null) return left === null ? -1 : 1;
  throw new TypeError("Map keys must be identifiers, indices or paths");
}

interface IPresence {
  runs?: { left: readonly unknown[]; right: readonly unknown[]; start: number; end: number }[];
}
