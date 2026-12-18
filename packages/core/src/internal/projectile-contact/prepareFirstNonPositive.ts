import { quadraticRoots } from "../polynomial-roots/quadraticRoots";

/**
 * Prepare `a t^2 + b t + c` for the least second from `start` to `end` where it
 * is not positive, or Infinity where there is none: `start` itself where it
 * already holds, else the first root after it.
 */
export function prepareFirstNonPositive(
  a: number,
  b: number,
  c: number,
  doubleAbove: (x: number) => number,
  doubleBelow: (x: number) => number,
): (start: number, end: number) => number {
  function value(t: number): number {
    return (a * t + b) * t + c;
  }
  const roots: readonly number[] = quadraticRoots(a, b, c);
  return (start: number, end: number): number => {
    if (value(start) <= 0) return start;
    let least: number = Infinity;
    for (const root of roots)
      if (root > start && root <= end && root < least) least = root;
    if (least === Infinity) return least;

    // The formula's root can round a few doubles to either side of the
    // crossing. A contact is the first second at or inside the surface, as
    // the sweep reports it, so settle on the least double after `start` whose
    // value is not positive: up while the root reads clear, then down while
    // the double before it still touches.
    let t: number = least;
    for (let k: number = 0; k < 64 && value(t) > 0 && t < end; ++k)
      t = doubleAbove(t);
    for (let k: number = 0; k < 64; ++k) {
      const before: number = doubleBelow(t);
      if (before <= start || value(before) > 0) break;
      t = before;
    }
    return value(t) <= 0 ? t : Infinity;
  };
}
