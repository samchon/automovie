import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * How far a stepping foot has travelled and its sole has risen through a swing.
 *
 * Given the bearing height, the foot is at rest on both supports. The rise and
 * the fall are each a minimum-jerk half of the swing, and the foot travels and
 * turns on one minimum-jerk share between its take-off and its landing
 * (lipm_walking_controller, `SwingFoot.cpp`, `reset` lines 36–75, `updateZ`,
 * `updateXY` and `updatePitch`, CNRS-UM LIRMM, BSD-2-Clause). There the
 * take-off and landing durations are configured; here they last until the sole
 * has risen by the bearing height, within which the audit still reads the foot
 * as on the floor.
 *
 * Without it, the sole rises by a half sine of time and the foot travels
 * throughout.
 */
export function prepareHumanFootSwingTiming(
  clearance: number,
  bearing: number,
): (ratio: number) => { travel: number; lift: number } {
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const rests: boolean = bearing > 0;
  const clearAt: number =
    rests && bearing < clearance
      ? AutoMovieCoreMotionSampling.prepareMinimumJerkTime()(
          bearing / clearance,
        ) / 2
      : 0;
  const width: number = 1 - 2 * clearAt;
  return (ratio) => {
    const u: number = Math.min(1, Math.max(0, ratio));
    return {
      travel: share(Math.min(1, Math.max(0, (u - clearAt) / width))),
      lift:
        clearance *
        (rests ? share(2 * Math.min(u, 1 - u)) : Math.sin(Math.PI * u)),
    };
  };
}
