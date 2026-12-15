import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { AutoMovieMotionHumanPerformance } from "../../primitives/human/perform/AutoMovieMotionHumanPerformance";

/**
 * Read the already prepared owner entry for a performer starting a replacement
 * action at the join.
 */
export function joinEntry(
  performance: Pick<AutoMovieMotionHumanPerformance, "segments">,
  subject: string,
  retained: number,
  join: number,
): IAutoMovieMotionHumanEntryState | undefined {
  return performance
    .segments(subject)
    .find(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.entry >= retained && segment.entryTime === join,
    )?.context.entry;
}
