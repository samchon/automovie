import type { IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../../../posture/internal/HUMAN_FOOT_BEARING";

/* A raised floor fits the toe joint at its displayed height above the sole. */
export function crutchWalkTrajectoryFootOnFloor(
  toe: IAutoMovieVector3,
  ground: number,
): IAutoMovieVector3 {
  return { ...toe, y: ground <= HUMAN_FOOT_BEARING ? 0 : toe.y };
}
