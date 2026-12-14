import type { AutoMovieMotionSampleSide } from "@automovie/interface";

/** Project a source second, its side and its rate onto a reader's value. */
export type PlaybackProjection<T> = (
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number | undefined,
) => T;
