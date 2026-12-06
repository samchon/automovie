import type { IAutoMovieQuaternion } from "@automovie/interface";
import { inverse, multiply } from "../rotation/quaternion";

export function saturatePhysicalStanceBalance(
  actual: IAutoMovieQuaternion,
  intended: IAutoMovieQuaternion,
  limit: number,
): IAutoMovieQuaternion {
  let turn: IAutoMovieQuaternion = multiply(
    intended,
    inverse(actual),
  );
  if (turn.w < 0) turn = { x: -turn.x, y: -turn.y, z: -turn.z, w: -turn.w };
  const sine: number = Math.hypot(turn.x, turn.y, turn.z);
  const angle: number = 2 * Math.atan2(sine, turn.w);
  if (angle <= limit || sine <= 0) return intended;
  const half: number = limit / 2;
  const scale: number = Math.sin(half) / sine;
  return multiply(
    {
      x: turn.x * scale,
      y: turn.y * scale,
      z: turn.z * scale,
      w: Math.cos(half),
    },
    actual,
  );
}
