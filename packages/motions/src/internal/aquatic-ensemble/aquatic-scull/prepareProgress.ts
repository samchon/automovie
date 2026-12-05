import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IWindow } from "./IWindow";

/**
 * A segment's minimum-jerk progress over its window of a phase.
 */
export function prepareProgress({ start, end }: IWindow): (ratio: number) => number {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const span: number = end - start;
  return (ratio: number): number =>
    share(Math.min(1, Math.max(0, (ratio - start) / span)));
}
