import type { AutoMovieMotionSampleSide } from "@automovie/interface";

/** A validated playback clock whose source projection is bound per side. */
export interface IPlaybackClock<T> {
  /** Whether the source interval is one instant. */
  readonly pointSource: boolean;

  /** Opening parent second of the window. */
  readonly open: number;

  /** Closing parent second of the window. */
  readonly close: number;

  /** Side that reads a point source or a point window. */
  readonly pointSide: "before" | "after";

  /** Bind a parent-second reader for one approach side. */
  readonly bind: (side: AutoMovieMotionSampleSide) => (t: number) => T;
}
