import { AutoMovieCliCapture } from "../../capture/AutoMovieCliCapture";
import type { AutoMovieCliReviewTypes } from "../../review/AutoMovieCliReviewTypes";

/**
 * The capture a picked review mark draws its cell with when the caller supplies
 * none: the production's own `automovie capture`, run in `root` with the given
 * tokens through the Chromium capture host, its printed summary kept.
 *
 * It resolves to the record the capture wrote, and rejects with that summary
 * when a cell was not drawn, since a mark must not cite an undrawn cell.
 */
export function captureReviewPick(
  root: string,
  env: Readonly<Record<string, string | undefined>>,
): AutoMovieCliReviewTypes.PickCapture {
  return async (
    args: readonly string[],
  ): Promise<AutoMovieCliReviewTypes.IPickCaptureRecord> => {
    let output: string = "";
    let written: AutoMovieCliReviewTypes.IPickCaptureRecord | undefined;
    const status: number = await AutoMovieCliCapture.capture({
      root,
      args,
      env,
      write: (text: string): void => {
        output += text;
      },
      recorded: (file: string, text: string): void => {
        written = { file, text };
      },
    });
    if (status !== 0 || written === undefined)
      throw new Error(`The picked cell was not drawn.\n${output}`);
    return written;
  };
}
