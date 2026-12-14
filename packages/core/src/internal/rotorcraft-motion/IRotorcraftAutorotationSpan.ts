import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

/** The three independent readers for a single cue interval. */
export interface IRotorcraftAutorotationSpan {
  frame: (t: number) => IAutoMovieMotionFrameSample;
  speed: (t: number) => number;
  turn: (t: number) => number;
}
