import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The shorter rotation vector of a frame whose three axes are given, in radians.
 *
 * @param axes x, y and z of the first, second and third axis.
 */
export function readTurnVector(axes: Float64Array): Float64Array {
  const axis = (at: number): IAutoMovieVector3 => ({
    x: axes[at]!,
    y: axes[at + 1]!,
    z: axes[at + 2]!,
  });
  const turn: IAutoMovieQuaternion = AutoMovieGeometryMath.quaternionFromBasis(
    axis(0),
    axis(3),
    axis(6),
  );
  const short: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(
    turn.x,
    turn.y,
    turn.z,
    turn.w,
    short,
    0,
  );
  return short;
}
