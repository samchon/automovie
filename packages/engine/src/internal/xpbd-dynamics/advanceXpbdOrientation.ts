import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/** Advance and normalize the quaternion using half the world rotation vector. */
export function advanceXpbdOrientation(
  q: IAutoMovieQuaternion,
  halfAngle: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const dq: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    { x: halfAngle.x, y: halfAngle.y, z: halfAngle.z, w: 0 },
    q,
  );
  return AutoMovieEngineQuaternion.normalize({
    x: q.x + dq.x,
    y: q.y + dq.y,
    z: q.z + dq.z,
    w: q.w + dq.w,
  });
}
