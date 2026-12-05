import type { IAutoMovieHumanFootGeometry } from "@automovie/interface";

/**
 * The least length in `[from, to]` where a condition, false before and true
 * after, first holds: a scan of {@link ROOT_SCAN} intervals brackets it and
 * bisection closes the bracket, so the answer moves continuously with the
 * inputs (a search stepped to a grid flips with them).
 *
 * @param holds The condition.
 * @param from Start of the range.
 * @param to End of the range.
 * @param fallback The answer when it never holds.
 */
export function humanFootGeometryRoot(
  holds: IAutoMovieHumanFootGeometry.RootHolds,
  from: number,
  to: number,
  fallback: number,
): number {
  if (holds(from)) return from;
  let lo: number = from;
  // Infinity marks a search that found no holding station.
  let hi: number = Infinity;
  for (let i: number = 1; i <= ROOT_SCAN; i++) {
    const s: number = from + ((to - from) * i) / ROOT_SCAN;
    if (holds(s)) {
      hi = s;
      break;
    }
    lo = s;
  }
  if (hi === Infinity) return fallback;
  for (let i: number = 0; i < ROOT_BISECTIONS; i++) {
    const m: number = 0.5 * (lo + hi);
    if (holds(m)) hi = m;
    else lo = m;
  }

  return hi;
}

/**
 * Intervals of a root's bracketing scan.
 */
const ROOT_SCAN: number = 64;

/**
 * Bisections that close a root's bracket.
 */
const ROOT_BISECTIONS: number = 40;
