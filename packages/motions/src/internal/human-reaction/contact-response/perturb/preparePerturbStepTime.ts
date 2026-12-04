import type { IAutoMovieVector3 } from "@automovie/interface";
import { STAGGER_STEP_TIME } from "../../balance/stagger-bounds/STAGGER_STEP_TIME";

/**
 * Prepare the recovery step's swing time for a push: `stagger`'s step time for
 * a step forward when the push lies within 45 degrees of the heading,
 * backward when within 45 degrees of behind, and to the side otherwise; a
 * push of no level size steps forward.
 * Parameter yaw: The body's heading, degrees.
 * Returns: The reader of the swing's seconds by the push's impulse, N s.
 */
export function preparePerturbStepTime(
  yaw: number,
): (impulse: IAutoMovieVector3) => number {
  const facing: IAutoMovieVector3 = {
    x: Math.sin((yaw * Math.PI) / 180),
    y: 0,
    z: Math.cos((yaw * Math.PI) / 180),
  };
  return (impulse: IAutoMovieVector3): number => {
    const pushedAt: number = Math.hypot(impulse.x, impulse.z);
    const ahead: number =
      pushedAt > 0
        ? (impulse.x * facing.x + impulse.z * facing.z) / pushedAt
        : 1;
    return STAGGER_STEP_TIME[
      ahead >= Math.SQRT1_2
        ? "forward"
        : ahead <= -Math.SQRT1_2
          ? "backward"
          : "side"
    ];
  };
}
