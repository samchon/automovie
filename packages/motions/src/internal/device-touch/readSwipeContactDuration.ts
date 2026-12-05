import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Default to the 285.1 ms mean single-finger contact reported by Jeong. */
export function readSwipeContactDuration(request?: number): number {
  return AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    request ?? 0.2851,
    0,
    "s",
  );
}
