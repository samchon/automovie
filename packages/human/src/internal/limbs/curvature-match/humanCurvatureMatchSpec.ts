import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanCurvatureMatchParams } from "./IHumanCurvatureMatchParams";

/**
 * Validate injectable curvature-match parameters and emit the conic-loft
 * `ICurvatureMatch` specification record.
 *
 * Domain invariants (`Derived`):
 * - `anchor` must be a non-negative integer anchor index.
 * - Station knots must satisfy `startStationMm < enterStationMm <= leaveStationMm < endStationMm`
 *   so both C2 fade ramps have strictly positive spans and the plateau is well ordered.
 */
export function humanCurvatureMatchSpec(
  params: IHumanCurvatureMatchParams,
): IAutoMovieHumanConicLoft.ICurvatureMatch {
  if (!Number.isInteger(params.anchor) || params.anchor < 0)
    throw new Error("curvature match requires a non-negative integer anchor");
  if (!(params.startStationMm < params.enterStationMm))
    throw new Error(
      "curvature match requires startStationMm < enterStationMm",
    );
  if (!(params.enterStationMm <= params.leaveStationMm))
    throw new Error(
      "curvature match requires enterStationMm <= leaveStationMm",
    );
  if (!(params.leaveStationMm < params.endStationMm))
    throw new Error(
      "curvature match requires leaveStationMm < endStationMm",
    );
  return {
    anchor: params.anchor,
    stations: [
      params.startStationMm,
      params.enterStationMm,
      params.leaveStationMm,
      params.endStationMm,
    ],
  };
}
