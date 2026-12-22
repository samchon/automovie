import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";

/** The seconds a line takes from its first viseme to the end of its last. */
export function speechSeconds(
  { ranges, fps }: Context.IData<Pick<IAutoMovieMotionSpeechLine, "ranges" | "fps">>,
): number {
  return (ranges.at(-1)!.endFrame - ranges[0]!.startFrame) / fps;
}
