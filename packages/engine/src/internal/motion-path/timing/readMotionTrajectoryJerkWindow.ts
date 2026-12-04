import type { IAutoMovieSpeedProfile } from "@automovie/interface";

/**
 * The window a jerk cap asks of a profile: its greatest step of
 * acceleration, at rest before and after it, over the cap.
 */
export function readMotionTrajectoryJerkWindow(
  profile: IAutoMovieSpeedProfile.IProfile,
  jerk: number,
): number {
  let previous: number = 0;
  let step: number = 0;
  for (const phase of profile.phases) {
    step = Math.max(step, Math.abs(phase.acceleration - previous));
    previous = phase.acceleration;
  }
  step = Math.max(step, Math.abs(previous));
  return step / jerk;
}
