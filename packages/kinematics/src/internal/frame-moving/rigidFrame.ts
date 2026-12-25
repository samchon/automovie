import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";

/**
 * A frame that one link or the world carries, or `null` for any other.
 *
 * An offset from such a frame was folded into it when the staging was read.
 */
export function rigidFrame(
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrameFixed | null {
  return frame.type === "fixed" ? frame : null;
}
