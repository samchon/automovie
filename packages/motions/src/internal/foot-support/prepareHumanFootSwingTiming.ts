import { AutoMovieCoreMotionSampling } from "@automovie/core";

import { humanFootSwingRest } from "./humanFootSwingRest";

/**
 * How far a stepping foot has travelled and its sole has risen through a swing.
 *
 * Given the bearing height, the foot is at rest on both supports. The rise and
 * the fall are each a minimum-jerk half of the swing, and the foot travels and
 * turns on one minimum-jerk share between its take-off and its landing
 * (`jrl-umi3218/lipm_walking_controller` at 09bcbd609a, `src/SwingFoot.cpp`,
 * `SwingFoot::reset`, `updateZ`, `updateXY` and `updatePitch`, CNRS-UM LIRMM,
 * BSD-2-Clause: `zFirstChunk_` and `zSecondChunk_` over the halves,
 * `xyTakeoffChunk_` with no offset over `takeoffDuration_`, then
 * `xyAerialChunk_` over the rest less `landingDuration_`). There the take-off
 * and landing durations are configured; here they last until the sole has
 * risen by the bearing height on `zFirstChunk_`'s own minimum-jerk law
 * ({@link humanFootSwingRest}), within which the audit still reads the foot as
 * on the floor.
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
  const clearAt: number = humanFootSwingRest(clearance, bearing);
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
