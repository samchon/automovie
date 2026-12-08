import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/** A free or supported leg, with its state by elapsed seconds. */
export interface ISegment {
  start: number;
  state: (t: number) => AutoMovieEngineMotionBallistic.IState;
}
