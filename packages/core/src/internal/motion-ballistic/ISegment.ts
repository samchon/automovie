import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";

/** A free or supported leg, with its state by elapsed seconds. */
export interface ISegment {
  start: number;
  state: (t: number) => AutoMovieCoreMotionBallistic.IState;
}
