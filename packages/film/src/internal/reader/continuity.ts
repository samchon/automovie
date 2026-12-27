import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceShot,
} from "@automovie/interface";

import type { IShotReader } from "./IShotReader";
import { sameScene } from "./sameScene";
import { stagedContinuity } from "./stagedContinuity";

/** Compare one channel across a hard cut. A text says why it does not continue. */
export function continuity(
  previous: IShotReader,
  current: IShotReader,
  before: number,
  after: number,
  requirement: IAutoMovieSequenceShot.IContinuity,
  poses?: Parameters<typeof stagedContinuity>[5],
): Pick<IAutoMovieProductionReader.IContinuity, "compared" | "part" | "change"> | string {
  return sameScene(previous, current)
    ? stagedContinuity(
        previous.staged,
        current.staged,
        before,
        after,
        requirement,
        poses,
      )
    : "The two plays show different scenes.";
}
