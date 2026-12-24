import type { ISplinePoint } from "./ISplinePoint";
import type { IWayPart } from "./IWayPart";
import type { IWayPoint } from "./IWayPoint";
import { fitSpline } from "./fitSpline";
import { roundPoints } from "./roundPoints";

/**
 * Join points by splines that end at each corner.
 *
 * With `timed` the parameter is the share of the time. Two neighbours at one value are then
 * a stand with no slope at either, both ends without a slope rest, and so does a corner. A
 * slope that the spline chose is shortened where it would lead past a neighbour and back.
 *
 * A point with a round is moved within it first. The ends of the way, its corners and its
 * stands keep their values.
 *
 * @param same Whether two values are one, so that only rest can be between them.
 */
export function joinPoints(
  points: readonly IWayPoint[],
  timed: boolean,
  same: (a: readonly number[], b: readonly number[]) => boolean,
): IWayPart {
  const last: number = points.length - 1;
  const rest: readonly number[] = points[0]!.value.map(() => 0);
  const slopes: (readonly number[] | null)[] = points.map(({ slope }) => slope);
  const cuts: Set<number> = new Set([0, last]);
  const moves = (index: number): boolean => points[index]!.slope?.some((
    value,
  ) => value !== 0) ??
    false;
  points.forEach((point, index) => {
    if (point.corner) cuts.add(index);
    if (!timed) return;
    if (index === 0 || index === last || point.corner) slopes[index] ??= rest;
    if (
      index === last || moves(index) || moves(index + 1) || !same(point.value, points[index + 1]!.value)
    )
      return;
    for (const one of [index, index + 1]) {
      slopes[one] = rest;
      cuts.add(one);
    }
  });

  const times: number[] = [points[0]!.at];
  const coefficients: number[] = [];
  const borders: readonly number[] = [...cuts].sort((a, b) => a - b);
  for (let run: number = 1; run < borders.length; ++run) {
    const [from, to] = [borders[run - 1]!, borders[run]!];
    const placed: readonly (readonly number[])[] = roundPoints(
      points.slice(from, to + 1).map(({ at, value, round }, index) => ({
        at,
        value,
        slope: slopes[from + index]!,
        round: index === 0 || index === to - from ? 0 : round,
      })),
    );
    const hard: Map<number, readonly number[]> = new Map();
    let part: IWayPart | null = null;
    while (!part) {
      const fitted: IWayPart = fitSpline(
        points.slice(from, to + 1).map((point, index): ISplinePoint => {
          const stated: ISplinePoint["slope"] = slopes[from + index]!;
          return {
            at: point.at,
            value: placed[index]!,
            bend: point.bend,
            slope: hard.get(from + index) ?? stated,
            hard: hard.has(from + index),
          };
        }),
      );
      if (!timed) {
        part = fitted;
        break;
      }
      // One more slope is held in each round, so there are no more rounds than points.
      const found: number = hard.size;
      for (let index: number = from + 1; index < to; ++index) {
        if (slopes[index] || hard.has(index)) continue;
        const piece: number = fitted.times.indexOf(points[index]!.at);
        const slope: readonly number[] = rest.map(
          (_, c) => fitted.coefficients[4 * (rest.length * piece + c) + 1]!,
        );
        let share: number = 1;
        for (const near of [index - 1, index]) {
          const [a, b] = [placed[near - from]!, placed[near + 1 - from]!];
          const way: readonly number[] = b.map((value, c) => value - a[c]!);
          const along: number = way.reduce(
            (sum, value, c) => sum + value * slope[c]!,
            0,
          );
          const most: number = (STEEPEST *
            way.reduce((sum, value) => sum + value * value, 0)) /
            (points[near +
            1]!.at -
            points[near]!.at);
          if (along > most) share = Math.min(share, most / along);
        }
        if (share < 1) hard.set(index, slope.map((value) => share * value));
      }
      if (hard.size === found) part = fitted;
    }
    times.push(...part.times.slice(1));
    coefficients.push(...part.coefficients);
  }
  return { times, coefficients };
}

/** Slope over the mean one from which a cubic between two values turns back. */
const STEEPEST = 3;
