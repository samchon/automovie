import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";


/** Advance and normalize the quaternion using half the world rotation vector. */
export function advanceXpbdOrientation(
  q: IAutoMovieQuaternion,
  halfAngle: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const dq: IAutoMovieQuaternion = multiplyQuaternion(
    { x: halfAngle.x, y: halfAngle.y, z: halfAngle.z, w: 0 },
    q,
  );
  return normalizeQuaternion({
    x: q.x + dq.x,
    y: q.y + dq.y,
    z: q.z + dq.z,
    w: q.w + dq.w,
  });
}
