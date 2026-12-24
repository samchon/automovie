import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedDuration, IAutoMovieStagedCurve } from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentPlan } from "./IMomentPlan";

/**
 * Read each curve at the second at which its duration begins.
 *
 * A duration that never begins and a curve of which no key comes have no entry. One that began
 * before the present second keeps what was read then, because nothing that comes later changes
 * it.
 *
 * @param seconds Seconds of the last solve, not a number for a moment that does not come.
 * @param forward Whether durations that follow each other are read one behind the other, each
 *   at the second that the wishes before it give. That is exact when nothing presses them.
 */
export function readCurveWishes(
  curves: readonly ICurveWish[],
  { seconds: known, now, wishes: before }: IMomentPlan,
  seconds: Float64Array,
  forward: boolean,
): ReadonlyMap<number, number> {
  const end: number = seconds.reduce((last: number, second: number): number => (second > last ? second : last), 0);
  const written: Map<IAutoMovieResolvedDuration.ICurve, IAutoMovieStagedCurve | null> = new Map();
  const writtenOf = (curve: IAutoMovieResolvedDuration.ICurve): IAutoMovieStagedCurve | null => {
    const kept: IAutoMovieStagedCurve | null | undefined = written.get(curve);
    if (kept !== undefined) return kept;
    const made: IAutoMovieStagedCurve | null = AutoMovieKinematicsNumberWriting.write({
      scalar: curve, seconds: curve.keys.map(({ moment }): number => seconds[moment]!), interval: { start: 0, end },
    });
    written.set(curve, made);
    return made;
  };

  const value: Float64Array = new Float64Array(1);
  const ends: Map<number, number> = new Map();
  const wishes: Map<number, number> = new Map();
  const coming: readonly ICurveWish[] = curves
    .filter(({ from }: ICurveWish): boolean => seconds[from]! >= 0)
    .sort((a: ICurveWish, b: ICurveWish): number => seconds[a.from]! - seconds[b.from]! || a.index - b.index);
  for (const { index, from, to, least, most, curve } of coming) {
    const begun: number | null = known[from] ?? null;
    if (now !== null && begun !== null && begun < now) {
      const kept: number | undefined = before.get(index);
      if (kept !== undefined) wishes.set(index, kept);
      continue;
    }
    const keyed: IAutoMovieStagedCurve | null = writtenOf(curve);
    if (keyed === null) continue;
    const solved: number = seconds[from]!;
    const second: number = (forward ? ends.get(from) : undefined) ?? solved;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(keyed, second, "right", value);
    wishes.set(index, value[0]!);
    ends.set(to, second + Math.min(most, Math.max(least, value[0]!)));
  }
  return wishes;
}
