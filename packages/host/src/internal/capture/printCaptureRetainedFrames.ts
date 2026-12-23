import type {
  IAutoMovieResult,
  IAutoMovieRetainedFrameError,
} from "@automovie/interface";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";

/**
 * Print a retained lookup as one JSON line. An unavailable frame is
 * unverified evidence, so it sets status 1 like an undrawn capture cell.
 *
 * @param next The first requested frame the lookup left out, or null when it
 *   covers the whole range.
 */
export function printCaptureRetainedFrames(
  write: (text: string) => void,
  found: readonly IAutoMovieResult<
    AutoMovieHostCapture.IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  >[],
  next: number | null,
): number {
  let status: number = 0;
  write(
    JSON.stringify({
      frames: found.map((frame) => {
        const { frame: index, picture }: AutoMovieHostCapture.IRetainedFrameValue =
          frame.value;
        if (!frame.success || picture === null) {
          status = 1;
          return {
            success: false,
            frame: index,
            reason: frame.success
              ? "The retained frame contains no verified PNG."
              : frame.errors.map(({ reason }) => reason).join("\n"),
          };
        }
        return { success: true, frame: index, ...picture };
      }),
      next,
    }) + "\n",
  );
  return status;
}
