import type { ITimingProfile } from "./ITimingProfile";
import { squareAt } from "./squareAt";

/**
 * The mix of the fastest and the slowest profile that takes a duration.
 *
 * Every limit is a linear bound on squared rates, so each mix of two profiles that keep
 * it keeps it too. The seconds fall smoothly and convexly as the share of the fast one
 * grows, so safeguarded Newton with the analytic duration derivative stops directly at
 * the stated time tolerance without per-probe array allocations.
 *
 * @reference [TOPP-RA](https://github.com/hungpham2511/toppra): blending fast and slow path profiles to reach a target duration.
 */
export function mixProfiles(
  fast: ITimingProfile,
  slow: ITimingProfile,
  duration: number,
  tolerance: number = 1e-6,
): ITimingProfile {
  const places: number[] = [...new Set([...fast.places, ...slow.places])].sort(
    (a: number, b: number): number => a - b,
  );
  const count: number = places.length;
  const quick: Float64Array = new Float64Array(count);
  const late: Float64Array = new Float64Array(count);
  const diff: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const place: number = places[i]!;
    const q: number = squareAt(fast, place);
    const l: number = squareAt(slow, place);
    quick[i] = q;
    late[i] = l;
    diff[i] = q - l;
  }

  const evalTime = (share: number): readonly [seconds: number, slope: number] => {
    let seconds: number = 0;
    let slope: number = 0;
    const prevSq: number = late[0]! + share * diff[0]!;
    let prevRoot: number = Math.sqrt(Math.max(0, prevSq));
    let prevDiff: number = diff[0]!;
    for (let cell: number = 0; cell < count - 1; ++cell) {
      const nextSq: number = late[cell + 1]! + share * diff[cell + 1]!;
      const nextRoot: number = Math.sqrt(Math.max(0, nextSq));
      const nextDiff: number = diff[cell + 1]!;
      const denom: number = prevRoot + nextRoot;
      const ds: number = places[cell + 1]! - places[cell]!;
      if (denom <= 0) return [Infinity, -Infinity];
      const cellTime: number = (2 * ds) / denom;
      seconds += cellTime;
      const dPrev: number = prevRoot > 0 ? prevDiff / (2 * prevRoot) : prevDiff > 0 ? Infinity : 0;
      const dNext: number = nextRoot > 0 ? nextDiff / (2 * nextRoot) : nextDiff > 0 ? Infinity : 0;
      slope -= (cellTime / denom) * (dPrev + dNext);
      prevRoot = nextRoot;
      prevDiff = nextDiff;
    }
    return [seconds, slope];
  };

  let lo: number = 0;
  let hi: number = 1;
  let share: number = 0.5;
  const stopSeconds: number = 0.5 * tolerance;
  for (let i: number = 0; i < 32; ++i) {
    const [seconds, slope] = evalTime(share);
    const err: number = seconds - duration;
    if (Math.abs(err) <= stopSeconds) break;
    if (err > 0) lo = share;
    else hi = share;
    if (hi - lo <= 16 * Number.EPSILON) {
      share = hi;
      break;
    }
    const next: number = slope < 0 && slope > -Infinity
      ? share - err / slope
      : 0.5 * (lo + hi);
    if (next > lo && next < hi) share = next;
    else {
      const mid: number = 0.5 * (lo + hi);
      if (mid === lo || mid === hi) {
        share = hi;
        break;
      }
      share = mid;
    }
  }

  const squares: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i)
    squares[i] = share * quick[i]! + (1 - share) * late[i]!;
  return {
    places,
    squares,
    reached: places.slice(1).map((): null => null),
  };
}
