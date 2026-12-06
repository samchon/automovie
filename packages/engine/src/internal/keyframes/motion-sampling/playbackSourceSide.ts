import type { AutoMovieMotionSampleSide } from "@automovie/interface";

/** The source side a parent side reads at a rate: swapped when it runs backward. */
export function playbackSourceSide(
  side: AutoMovieMotionSampleSide,
  rate: number,
): AutoMovieMotionSampleSide {
  if (side === "both" || rate > 0) return side;
  return side === "before" ? "after" : "before";
}
