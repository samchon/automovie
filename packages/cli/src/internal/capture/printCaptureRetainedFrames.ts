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
      frames: found.frames.map((frame) => {
        if (!frame.success)
          return {
            success: false,
            frame: frame.value.frame,
            reason: frame.errors.map(({ reason }) => reason).join("\n"),
          };
        const { frame: index, file, fileSha256, inspection, presentation } =
          frame.value;
        return {
          success: true,
          frame: index,
          file,
          fileSha256,
          inspection,
          ...(presentation === undefined ? {} : { presentation }),
        };
      }),
    }) + "\n",
  );
  return found.frames.some(
    (frame: AutoMovieCliCaptureTypes.RetainedFrame): boolean => !frame.success,
  )
    ? 1
    : 0;
}
