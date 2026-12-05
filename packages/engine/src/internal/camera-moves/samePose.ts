import { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { ICameraKey } from "./ICameraKey";

/**
 * Whether a key already holds a pose: positions within 1e-9 m and rotations
 * within 1e-12 of the same orientation, either quaternion sign.
 */
export function samePose(
  key: ICameraKey,
  pos: IAutoMovieVector3,
  rot: IAutoMovieQuaternion,
): boolean {
  const dot: number =
    key.rot.x * rot.x +
    key.rot.y * rot.y +
    key.rot.z * rot.z +
    key.rot.w * rot.w;
  return (
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(key.pos, pos),
    ) < 1e-9 && Math.abs(dot) > 1 - 1e-12
  );
}
