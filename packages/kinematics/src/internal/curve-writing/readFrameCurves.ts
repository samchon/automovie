import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { turningOf } from "../frame-moving/turningOf";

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
  // Test the sided sample, including any terminal or repeat rise. At identity each
  // angular component includes a positive zero from its rate times the inverse's w.
  const stillIdentity: boolean = raw.w === 1 &&
    Object.is(raw.x, 0) && Object.is(raw.y, 0) && Object.is(raw.z, 0) &&
    Object.is(rates[3], 0) && Object.is(rates[4], 0) &&
    Object.is(rates[5], 0) && Object.is(rates[6], 0);
  const rotation: IAutoMovieQuaternion = stillIdentity ? raw : AutoMovieGeometryQuaternion.normalize(raw);
  return {
    at: {
      position: { x: values[0]!, y: values[1]!, z: values[2]! },
      rotation,
    },
    velocity: {
      linear: { x: rates[0]!, y: rates[1]!, z: rates[2]! },
      angular: stillIdentity ? { x: 0, y: 0, z: 0 } : turningOf(raw, rotation, {
        x: rates[3]!,
        y: rates[4]!,
        z: rates[5]!,
        w: rates[6]!,
      }),
    },
  };
}
