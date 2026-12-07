import {
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The rotation vector from one quaternion to another in the first one's own
 * frame, both `x, y, z, w`: what a rotation segment holds of its reads.
 */
export function prepareRelateHumanRotation(
  from: readonly number[],
): (to: readonly number[]) => readonly number[] {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse({
    x: from[0]!,
    y: from[1]!,
    z: from[2]!,
    w: from[3]!,
  });
  return (to: readonly number[]): readonly number[] => {
    const r: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(
      AutoMovieEngineQuaternion.multiply(inverse, {
        x: to[0]!,
        y: to[1]!,
        z: to[2]!,
        w: to[3]!,
      }),
    );
    return [r.x, r.y, r.z];
  };
}
