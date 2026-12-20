import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IHumanCurvatureMatchParams } from "./IHumanCurvatureMatchParams";

const SMOOTHER: (t: number) => number =
  AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

/**
 * Evaluate the C2 quintic plateau blend share `alpha(s) in [0, 1]` at axial
 * station `stationMm` for a curvature-matching window.
 *
 * Mathematical basis (`Derived`):
 * - Computes `S((s - s_0) / (s_1 - s_0)) * S((s_3 - s) / (s_3 - s_2))` where
 *   `S(t) = 6 t^5 - 15 t^4 + 10 t^3` clamped to `[0, 1]`.
 * - Satisfies `alpha(s) = 0` for `s <= s_0` and `s >= s_3`, `alpha(s) = 1`
 *   identically on `[s_1, s_2]`, and continuous first and second derivatives
 *   across all four window knots.
 */
export function humanCurvatureMatchShare(
  stationMm: number,
  params: IHumanCurvatureMatchParams,
): number {
  const {
    startStationMm,
    enterStationMm,
    leaveStationMm,
    endStationMm,
  }: IHumanCurvatureMatchParams = params;
  if (!(startStationMm < enterStationMm))
    throw new Error(
      "curvature match requires startStationMm < enterStationMm",
    );
  if (!(enterStationMm <= leaveStationMm))
    throw new Error(
      "curvature match requires enterStationMm <= leaveStationMm",
    );
  if (!(leaveStationMm < endStationMm))
    throw new Error(
      "curvature match requires leaveStationMm < endStationMm",
    );
  return (
    SMOOTHER(
      (stationMm - startStationMm) / (enterStationMm - startStationMm),
    ) *
    SMOOTHER((endStationMm - stationMm) / (endStationMm - leaveStationMm))
  );
}
