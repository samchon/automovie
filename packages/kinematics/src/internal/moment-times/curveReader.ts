import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentPlan } from "./IMomentPlan";

/**
 * Prepare what a curve wants for a duration that begins at a second.
 *
 * The answer is `null` when no key of the curve comes, so that nothing is wanted. A duration
 * that began before the present second keeps what was read then, because nothing that comes
 * later changes it. Each curve is written once, when it is first read.
 *
 * @param seconds Where the keys stand, by the number of their moment, `Infinity` for one
 *   that does not come.
 */
export function curveReader(
  { seconds: known, now, wishes }: IMomentPlan,
  seconds: Float64Array,
): (wish: ICurveWish, second: number) => number | null {
  const end: number = seconds.reduce(
    (last: number, second: number): number => (second > last && second < Infinity
      ? second
      : last),
    0,
  );
  const written: Map<IAutoMovieResolvedDuration.ICurve, IAutoMovieStagedCurve | null> = new Map();
  const value: Float64Array = new Float64Array(1);
  return (
    { index, from, curve }: ICurveWish,
    second: number,
  ): number | null => {
    const begun: number | null = known[from];
    if (now !== null && begun !== null && begun < now)
      return wishes.get(index) ??
      null;
    let keyed: IAutoMovieStagedCurve | null | undefined = written.get(curve);
    if (keyed === undefined) {
      keyed = AutoMovieKinematicsNumberWriting.write({
        scalar: curve, seconds: curve.keys.map(({ moment }): number => seconds[moment]), interval: { start: 0, end },
      });
      written.set(curve, keyed);
    }
    if (keyed === null) return null;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      keyed,
      second,
      "right",
      value,
    );
    return value[0];
  };
}
