import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { EquineExpressionAdmissionHeld } from "./EquineExpressionAdmissionHeld";

/**
 * A cue's minimum-jerk share at a second: zero outside its window, one when
 * fully held.
 * Parameter cue: The cue.
 * Returns: The reader of the film second: the share, 0 to 1.
 */
export function prepareEnvelopeEquineExpressionAdmission(cue: EquineExpressionAdmissionHeld): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    if (t <= cue.from || t >= cue.to) return 0;
    return share(
      Math.min(1, (t - cue.from) / cue.ease, (cue.to - t) / cue.ease),
    );
  };
}
