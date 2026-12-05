import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { ITow } from "./ITow";

/**
 * Metres along the tow at a second of it, at the tow speed with a
 * minimum-jerk start and stop.
 */
export function prepareAlong(tow: ITow): (t: number) => number {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    tow.length * share(Math.min(1, Math.max(0, t / tow.end)));
}
