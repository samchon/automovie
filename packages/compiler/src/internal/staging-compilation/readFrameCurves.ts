import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMoving } from "./IMoving";

/**
 * Read a frame from the curves of its place and attitude, in the axes in which they are
 * stated. Without a curve of its attitude it stands turned as these axes are.
 */
export function readFrameCurves(
  place: IAutoMovieStagedCurve,
  attitude: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
): IMoving {
  const values: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const rates: Float64Array = new Float64Array(7);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    place,
    second,
    side,
    values,
    rates,
    0,
  );
  if (attitude !== null)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, side, values, rates, 3);

  const raw: IAutoMovieQuaternion = {
    x: values[3]!,
    y: values[4]!,
    z: values[5]!,
    w: values[6]!,
  };
  const length: number = Math.sqrt(AutoMovieGeometryQuaternion.dot(raw, raw));
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
    raw,
  );
  // The part of the rate along the four numbers changes their length alone, and the
  // vector part of the product leaves it out by itself.
  const turning: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    {
      x: rates[3]! / length,
      y: rates[4]! / length,
      z: rates[5]! / length,
      w: rates[6]! / length,
    },
    AutoMovieGeometryQuaternion.inverse(rotation),
  );
  const twice: number = AutoMovieGeometryMath.degrees(2);
  return {
    at: { position: { x: values[0]!, y: values[1]!, z: values[2]! }, rotation },
    velocity: {
      linear: { x: rates[0]!, y: rates[1]!, z: rates[2]! },
      angular: {
        x: twice * turning.x,
        y: twice * turning.y,
        z: twice * turning.z,
      },
    },
  };
}
