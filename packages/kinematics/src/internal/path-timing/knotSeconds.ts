import type { ILengthTable } from "./ILengthTable";

/**
 * Index the changes of piece once for all cells of a length law. A cell crosses
 * only changes strictly inside its length range. Keep table order even if the
 * lengths fall, since a later cut cannot precede a cut already written.
 *
 * Linear and quadratic cells invert in closed form; monotone cubic cells invert
 * by safeguarded Newton using the cell coefficients read once.
 *
 * @returns The seconds of the cuts in a cubic cell, including its ends.
 */
export function knotSeconds(
  { lengths, pieces }: ILengthTable,
  timeTolerance?: number,
): (law: Float64Array, duration: number) => readonly number[] {
  const changes: number[] = [];
  let ordered: boolean = true;
  let previous = pieces[0];
  for (let part: number = 1; part < pieces.length; ++part) {
    const current = pieces[part];
    if (current === previous) continue;
    previous = current;
    const length: number = lengths[part]!;
    ordered &&= length >= (changes[changes.length - 1] ?? -Infinity);
    changes.push(length);
  }
  return (law, duration) => {
    const seconds: number[] = [0];
    const c0: number = law[0]!;
    const c1: number = law[1]!;
    const c2: number = law[2]!;
    const c3: number = law[3]!;
    const span: number = duration * (c1 + duration * (c2 + duration * c3));
    const end: number = c0 + span;
    const near: number =
      timeTolerance !== undefined && timeTolerance > 0
        ? Math.min(duration * 0.25, timeTolerance)
        : duration * SECOND_TOLERANCE;
    let first: number = 0;
    let high: number = changes.length;
    while (ordered && first < high) {
      const middle: number = Math.floor((first + high) / 2);
      if (changes[middle]! <= c0) first = middle + 1;
      else high = middle;
    }
    let lastSecond: number = 0;
    for (let part: number = first; part < changes.length; ++part) {
      const length: number = changes[part]!;
      if (ordered && length >= end) break;
      if (length <= c0 || length >= end) continue;
      const delta: number = length - c0;
      const second: number = solveCutSecond(
        c1,
        c2,
        c3,
        delta,
        span,
        ordered ? lastSecond : 0,
        duration,
        near,
      );
      if (second > lastSecond + near && second < duration - near) {
        seconds.push(second);
        lastSecond = second;
      }
    }
    seconds.push(duration);
    return seconds;
  };
}

/** Solve `t * (c1 + t * (c2 + t * c3)) = delta` on `[low, duration]` to width `near`. */
function solveCutSecond(
  c1: number,
  c2: number,
  c3: number,
  delta: number,
  span: number,
  low: number,
  duration: number,
  near: number,
): number {
  if (c3 === 0 && c2 === 0)
    return c1 > 0 ? Math.min(duration, Math.max(low, delta / c1)) : low;
  if (c3 === 0 && c1 >= 0) {
    const disc: number = c1 * c1 + 4 * c2 * delta;
    if (disc >= 0) {
      const root: number = (2 * delta) / (c1 + Math.sqrt(disc));
      if (root >= low && root <= duration) return root;
    }
  }
  let lo: number = low;
  let hi: number = duration;
  let t: number = span > 0 ? (duration * delta) / span : (lo + hi) / 2;
  if (t <= lo || t >= hi) t = (lo + hi) / 2;
  // Newton steps can crawl along one side and leave the bracket open. Past their
  // cap only halving is left, so no open bracket is answered.
  for (let iteration: number = 0; ; ++iteration) {
    const value: number = t * (c1 + t * (c2 + t * c3)) - delta;
    if (value === 0) return t;
    if (value < 0) lo = t;
    else hi = t;
    if (hi - lo <= near) return (lo + hi) / 2;
    const slope: number = iteration < MAX_ITERATIONS ? c1 + t * (2 * c2 + 3 * c3 * t) : 0;
    if (slope > 0) {
      const step: number = value / slope;
      const next: number = t - step;
      if (next > lo && next < hi) {
        t = next;
        if (Math.abs(step) <= near) return t;
        continue;
      }
    }
    const mid: number = (lo + hi) / 2;
    if (mid === lo || mid === hi) return mid;
    t = mid;
  }
}

/** Width to which a second is found when no caller tolerance is stated, a share of the time. */
const SECOND_TOLERANCE = 1e-13;

/** Newton steps of the inversion of a monotone cubic cell before only halving is left. */
const MAX_ITERATIONS = 32;
