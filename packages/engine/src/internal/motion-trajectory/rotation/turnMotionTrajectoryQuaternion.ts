import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/**
 * Turn `q` by `exp(v/2)` in its body frame; null or absent blocks stay
 * unchanged.
 */
export function turnMotionTrajectoryQuaternion(
  q: IAutoMovieQuaternion | null,
  v: IAutoMovieVector3 | undefined,
): IAutoMovieQuaternion | null {
  if (q === null || v === undefined) return q;
  const angle: number = Math.hypot(v.x, v.y, v.z);
  if (angle === 0) return q;
  const half: number = angle / 2;
  const sine: number = Math.sin(half);
  return AutoMovieEngineQuaternion.multiply(q, {
    x: (v.x / angle) * sine,
    y: (v.y / angle) * sine,
    z: (v.z / angle) * sine,
    w: Math.cos(half),
  });
}
