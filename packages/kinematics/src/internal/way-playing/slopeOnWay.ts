import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How fast the parameter of a way runs while its thing has a stated velocity.
 *
 * Only the part of the velocity along the way counts, because the way decides the
 * direction. A way that stands still there gives 0.
 */
export function slopeOnWay(
  place: IAutoMovieStagedCurve,
  parameter: number,
  velocity: IAutoMovieVector3 | null | undefined,
): number {
  if (velocity === null || velocity === undefined) return 0;
  const values: Float64Array = new Float64Array(3);
  const slopes: Float64Array = new Float64Array(3);
  const side: "left" | "right" = parameter > 0 ? "left" : "right";
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    place,
    parameter,
    side,
    values,
    slopes,
    0,
  );
  const slope: IAutoMovieVector3 = {
    x: slopes[0]!,
    y: slopes[1]!,
    z: slopes[2]!,
  };
  const square: number = AutoMovieGeometryVector3.dot(slope, slope);
  return square > 0
    ? AutoMovieGeometryVector3.dot(velocity, slope) / square
    : 0;
}
