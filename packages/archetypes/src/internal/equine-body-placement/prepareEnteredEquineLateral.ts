import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IEquineLateralWindow } from "./IEquineLateralWindow";

/**
 * The minimum-jerk share of a figure at a second inside its leg: zero at the
 * leg's ends, one between its ramps.
 */
export function prepareEnteredEquineLateral(window: IEquineLateralWindow): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(
      Math.min(
        1,
        (t - window.from) / window.blend,
        (window.to - t) / window.blend,
      ),
    );
}
