import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";

/**
 * Choose the seconds at which the frames of additions are solved.
 *
 * Where a link begins or ends to be held, the difference has to go over from one that moves the
 * link to one that does not. It does so on the free side as fast as the additions change by
 * themselves: over the time in which they grow, or over the mean step between their keys where that
 * is shorter. No key in this time disturbs it, and two such times share what lies between them.
 *
 * @param keys Seconds that the additions need.
 * @param held The links of the bodies that move.
 * @param ramp Seconds over which the additions grow. One that is there at once has 0.
 * @returns Rising, with both ends of the interval.
 */
export function raisingSeconds(
  { start, end }: IAutoMovieMotionInterval,
  keys: readonly number[],
  held: readonly AutoMovieKinematicsMotionAddition.IHeldLink[],
  ramp: number,
  changes: readonly number[] = [],
): readonly number[] {
  let least = Infinity;
  let most = -Infinity;
  for (const key of keys) {
    least = Math.min(least, key);
    most = Math.max(most, key);
  }
  const step = keys.length > 1 ? (most - least) / (keys.length - 1) : 0;
  const pace = Math.min(ramp > 0 ? ramp : Infinity, step > 0 ? step : Infinity);
  const links = new Map<string, IAutoMovieMotionInterval[]>();
  for (const { body, link, interval } of held) {
    const key = `${body}/${link}`;
    let list = links.get(key);
    if (list === undefined) links.set(key, list = []);
    list.push(interval);
  }
  const borders: IBorder[] = [];
  const add = (second: number, toward: -1 | 1): void => {
    if (start <= second && second <= end) borders.push({ second, toward });
  };
  // Only the outside of a continuous hold is a change, also where two statements meet.
  for (const intervals of links.values()) {
    intervals.sort((a, b) => a.start - b.start);
    let left = intervals[0]!.start;
    let right = intervals[0]!.end;
    for (const interval of intervals) {
      if (interval.start > right) {
        add(left, -1);
        add(right, 1);
        left = interval.start;
      }
      right = Math.max(right, interval.end);
    }
    add(left, -1);
    add(right, 1);
  }
  borders.sort((a, b) => a.second - b.second);
  const stops = [...new Set(borders.map(({ second }) => second))];
  const fades: IFade[] = [];
  let index = 0;
  for (const { second, toward } of borders) {
    if (second !== stops[index]) ++index;
    const room = toward < 0 ? second - start : end - second;
    const neighbour = stops[index + toward];
    const width = Math.min(
      pace,
      room,
      neighbour === undefined ? Infinity : Math.abs(neighbour - second) / 2,
    );
    if (width > 0) fades.push({ second, toward, width });
  }
  // A fade is shorter than the distance to the next border, even with the extra quarter.
  const before = new Map<number, number>();
  const after = new Map<number, number>();
  for (const { second, toward, width } of fades)
    (toward < 0 ? before : after).set(second, width * (1 + APART));
  const isFading = (key: number): boolean => {
    let lo = 0;
    let hi = stops.length;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (stops[mid]! < key) lo = mid + 1;
      else hi = mid;
    }
    const left = stops[lo - 1];
    const right = stops[lo];
    return (left !== undefined && key - left < (after.get(left) ?? 0)) ||
      (right !== undefined &&
        key < right &&
        right - key < (before.get(right) ??
        0));
  };
  const inner: readonly number[] = [
    ...borders.map(({ second }) => second),
    ...fades.map(({ second, toward, width }) => second + toward * width),
    ...keys.filter((key) => !isFading(key)),
    // Input cuts affect which law is in force. They cannot change the
    // declared pace used to blend out of a hold.
    ...changes.filter((key) => !isFading(key)),
  ].filter((second) => start + LEAST < second && second < end - LEAST).sort((
    a,
    b,
  ) => a - b);
  const kept = [start];
  for (const second of inner)
    if (second - kept.at(-1)! > LEAST) kept.push(second);
  kept.push(end);
  return kept;
}

/** Part of the time of a fade in which a key would lie too near to its end. */
const APART: number = 0.25;

/** Seconds below which two keys are one. A cubic between them would divide by nearly nothing. */
const LEAST: number = 1e-6;

/** Where a link begins or ends to be held. */
interface IBorder {
  /** The second. */
  readonly second: number;

  /** The side on which it is free, -1 for before. */
  readonly toward: -1 | 1;
}

/** The time beside a border in which the difference goes over. */
interface IFade extends IBorder {
  /** Its seconds. */
  readonly width: number;
}
