import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/**
 * Read the already prepared owner entry for a performer starting a replacement
 * action at the join.
 */
export function joinEntry(
  performance: Pick<IAutoMovieMotionHumanPlayback, "segments">,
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
