import type { AutoMovieCliCaptureTypes } from "../../capture/AutoMovieCliCaptureTypes";

/**
 * Print a retained lookup as one JSON line without the PNG bytes, which stay
 * at their recorded file. An unavailable frame is unverified evidence, so it
 * sets status 1 like an undrawn capture cell.
 */
export function printCaptureRetainedFrames(
  write: (text: string) => void,
  found: AutoMovieCliCaptureTypes.IRetainedFrames,
): number {
  write(
    JSON.stringify({
      requested: found.requested,
      truncated: found.truncated,
      frames: found.frames.map(
        (
          frame: AutoMovieCliCaptureTypes.RetainedFrame,
        ):
          | AutoMovieCliCaptureTypes.IUnavailableFrame
          | Omit<AutoMovieCliCaptureTypes.IRetainedPicture, "bytes"> =>
          !frame.success
            ? frame
            : {
                success: true,
                frame: frame.frame,
                file: frame.file,
                fileSha256: frame.fileSha256,
                inspection: frame.inspection,
                ...(frame.presentation === undefined
                  ? {}
                  : { presentation: frame.presentation }),
              },
      ),
    }) + "\n",
  );
  return found.frames.some(
    (frame: AutoMovieCliCaptureTypes.RetainedFrame): boolean => !frame.success,
  )
    ? 1
    : 0;
}
