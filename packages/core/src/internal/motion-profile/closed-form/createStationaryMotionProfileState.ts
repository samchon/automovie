import type { IAutoMovieMotionProfile } from "@automovie/interface";

/**
 * The state held before a start and after an end.
 */
export function createStationaryMotionProfileState(
  value: number,
): IAutoMovieMotionProfile.IState {
  return { value, rate: 0, acceleration: 0 };
}
