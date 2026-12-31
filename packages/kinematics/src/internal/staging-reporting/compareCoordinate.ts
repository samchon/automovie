import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ICubicExcursion } from "../least-work/ICubicExcursion";
import { cubicExcursions } from "../least-work/cubicExcursions";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import type { IDifference } from "./IDifference";

/**
 * Find the times in which a coordinate differs between two motions by more than a tolerance.
 *
 * Between two knots of either motion the difference is one cubic, so the ends of these times
 * and the greatest difference in each are roots, and none is searched. Times that touch are
 * one.
 *
 * @param interval Seconds in which both motions have the body.
 * @param reuse Optional raw per-cell excursion map from a prior report and target map for this run.
 * @param pending For growth only, windows still needing a witness. Cache whole cells even for a partial answer.
 * @param work Charged for every cell between two knots before the cells are compared.
 */
export function compareCoordinate(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  body: number,
  coordinate: number,
  tolerance: number,
  interval: IAutoMovieMotionInterval,
  reuse?: {
    readonly from?: ReadonlyMap<string, readonly ICubicExcursion[]>;
    readonly into?: Map<string, readonly ICubicExcursion[]>;
  },
  pending?: readonly IAutoMovieMotionInterval[],
  work?: IAutoMovieWorkObserver,
): readonly IDifference[] {
  const [own, other] = [played.bodies[body]!, laid.bodies[body]!];
  const { start, end } = interval;
  const knots: readonly number[] = [
    ...coordinateKnots(played, own, [coordinate], interval),
    ...coordinateKnots(laid, other, [coordinate], interval),
  ];
  work?.debit("operations", knots.length + 1);
  const cuts: readonly number[] = [
    start,
    ...[...new Set(knots)].sort((a, b) => a - b),
    end,
  ];
  const found: IDifference[] = [];
  for (const [index, to] of cuts.slice(1).entries()) {
    const from: number = cuts[index]!;
    if (pending && !pending.some((base) => from < base.end && to > base.start)) continue;
    const duration: number = to - from;
    const below: Float64Array = coordinateCubic(laid, other, coordinate, from);
    const above: Float64Array = coordinateCubic(played, own, coordinate, from);
    const key: string | null = reuse === undefined
      ? null
      : `${from}|${duration}|${tolerance}|${above[0]!}|${above[1]!}|${above[2]!}|${above[3]!}|${below[0]!}|${below[1]!}|${below[2]!}|${below[3]!}`;
    const cached: readonly ICubicExcursion[] | undefined =
      key === null ? undefined : reuse?.from?.get(key);
    const excursions: readonly ICubicExcursion[] = cached !== undefined
      ? cached
      : cubicExcursions(
          above.map((one, power) => one - below[power]!),
          from,
          duration,
          -tolerance,
          tolerance,
          undefined,
          { curve: above, bound: below },
        );
    if (key !== null) reuse?.into?.set(key, excursions);
    for (const { interval, value, worst, local } of excursions) {
      const piece: IDifference = { interval, most: value, worst, ...(local ? { local } : {}) };
      if (pending) {
        const remaining = pending.filter((base) => interval.start >= base.end || interval.end <= base.start);
        if (remaining.length === pending.length) continue;
        found.push(piece);
        if (remaining.length === 0) return found;
        pending = remaining;
        continue;
      }
      const before: IDifference | undefined = found.at(-1);
      if (!before || local || before.local || before.interval.end < interval.start) found.push(piece);
      else found[found.length - 1] = {
        ...(Math.abs(value) > Math.abs(before.most) ? piece : before),
        interval: { start: before.interval.start, end: Math.max(before.interval.end, interval.end) },
      };
    }
  }
  return found;
}
