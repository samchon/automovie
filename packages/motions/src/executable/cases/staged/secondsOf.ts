import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";

/** Seconds that beats or positions take one after another. One that waits for another moment counts nothing. */
export function secondsOf(beats: readonly { readonly arrives: AutoMovieMotionWhen }[]): number {
  return beats.reduce((sum, { arrives }) => sum + (typeof arrives === "number" ? arrives : 0), 0);
}
