import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turnAbout } from "./turnAbout";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * The three turns of an attitude in degrees, or `null` where the asked one has none.
 *
 * With one axis asked, its number is the turn about it, and both others tell how far the
 * rest leans. Otherwise all three are the components of the rotation vector.
 *
 * @param asked Which of the three turns are read as values.
 */
export function readTurns(
  rotation: IAutoMovieQuaternion,
  asked: readonly boolean[],
): readonly number[] | null {
  const only: number = asked.filter(Boolean).length === 1
    ? asked.indexOf(true)
    : -1;
  const out: Float64Array = new Float64Array(8);
  if (only === -1) {
    AutoMovieGeometryRotationVectorOperations.vectorOfTurn(
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
      out,
      0,
    );
    return [0, 1, 2].map((axis) => AutoMovieGeometryMath.degrees(out[axis]!));
  }
  const axis: IAutoMovieVector3 = AXES[only]!;
  const angle: number | null = turnAbout(rotation, axis);
  if (angle === null) return null;
  // The attitude is the lean after the turn, so the turn is taken off on its right.
  AutoMovieGeometryRotationVectorOperations.turnOfVector(
    -angle * axis.x,
    -angle * axis.y,
    -angle * axis.z,
    out,
    0,
  );
  const [x, y, z, w] = [out[0]!, out[1]!, out[2]!, out[3]!];
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(
    rotation.w * x + rotation.x * w + rotation.y * z - rotation.z * y,
    rotation.w * y - rotation.x * z + rotation.y * w + rotation.z * x,
    rotation.w * z + rotation.x * y - rotation.y * x + rotation.z * w,
    rotation.w * w - rotation.x * x - rotation.y * y - rotation.z * z,
    out,
    4,
  );
  return [0, 1, 2].map((index) =>
    AutoMovieGeometryMath.degrees(index === only ? angle : out[4 + index]!),
  );
}
