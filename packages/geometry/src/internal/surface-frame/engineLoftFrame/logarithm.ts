import type { IAutoMovieVector3 } from "@automovie/interface";

import { create } from "../../rotation/quaternion/create";
import { readBasisQuaternion } from "../../rotation/readBasisQuaternion";
import { rotationVectorLog } from "../../rotation/rotationVectorLog";

/** Rotation vector of a rotation matrix, its angle in `[0, π]`. */
export function logarithm(m: number[][]): [number, number, number] {
  // Through the unit quaternion, which stays accurate for small angles.
  const { x, y, z }: IAutoMovieVector3 = rotationVectorLog(
    readBasisQuaternion(
      m[0]![0]!,
      m[1]![0]!,
      m[2]![0]!,
      m[0]![1]!,
      m[1]![1]!,
      m[2]![1]!,
      m[0]![2]!,
      m[1]![2]!,
      m[2]![2]!,
      create,
      undefined,
    ),
  );
  return [x, y, z];
}
