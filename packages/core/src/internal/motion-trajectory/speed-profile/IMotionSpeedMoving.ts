import type { IAutoMovieSpeedProfile } from "@automovie/interface";

/**
 * Distance and speed inside one phase at a second.
 */
export interface IMotionSpeedMoving {
  (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration">;
}
