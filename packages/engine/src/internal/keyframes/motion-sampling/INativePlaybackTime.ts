import type { AutoMovieMotionLoop } from "@automovie/interface";

/** A native clip's length and loop. */
export interface INativePlaybackTime {
  readonly duration: number;
  readonly loop: AutoMovieMotionLoop;
}
