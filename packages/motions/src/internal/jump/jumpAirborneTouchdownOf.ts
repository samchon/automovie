import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJumpAirborneTouchdown } from "./IJumpAirborneTouchdown";
import { JUMP_AIRBORNE_STILL } from "./JUMP_AIRBORNE_STILL";

/**
 * The actual touchdown attitude: the planted ground phase absorbs the
 * landing and settles this pose offset after contact.
 */
export function jumpAirborneTouchdownOf(
  touch: IAutoMovieHumanPostureRotation,
): IJumpAirborneTouchdown {
  const turn: IAutoMovieQuaternion =
    touch.turn.w < 0
      ? {
          x: -touch.turn.x,
          y: -touch.turn.y,
          z: -touch.turn.z,
          w: -touch.turn.w,
        }
      : touch.turn;
  const sine: number = Math.hypot(turn.x, turn.y, turn.z);
  if (sine <= 0) return JUMP_AIRBORNE_STILL;
  const axis: IAutoMovieVector3 = {
    x: turn.x / sine,
    y: turn.y / sine,
    z: turn.z / sine,
  };
  const angle: number = (2 * Math.atan2(sine, turn.w) * 180) / Math.PI;
  return { about: touch.about, axis, angle };
}
