import { AutoMovieCoreMotionSampling } from "@automovie/core";

import type { IEquineLateralWindow } from "./IEquineLateralWindow";

/**
 * The minimum-jerk share of a figure at a second inside its leg: zero at the
 * leg's ends, one between its ramps.
 */
export function prepareEnteredEquineLateral(
  window: IEquineLateralWindow,
): (
  t: number,
) => number {
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(
      Math.min(
        1,
        (t - window.from) / window.blend,
        (window.to - t) / window.blend,
      ),
    );
}
