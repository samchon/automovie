import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternionScalars } from "./readNormalizedQuaternionScalars";
import { relativeQuaternionAngle } from "./relativeQuaternionAngle";

/**
 * Read inverse(a) * b's geodesic angle through the original scalar arithmetic.
 * Both entries retain inverse's conjugate normalization and the Hamilton/atan2
 * formula; neither constructs an intermediate quaternion. The separate
 * normalize(a) boundary used by actual chain errors lives in
 * readQuaternionAngleAfterNormalization.
 */
export function readQuaternionAngle(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return readNormalizedQuaternionScalars(
    -a.x,
    -a.y,
    -a.z,
    a.w,
    relativeQuaternionAngle,
    b,
  );
}
