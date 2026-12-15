import type { AutoMovieCoreMotionBallistic } from "../../../motion/trajectory/AutoMovieCoreMotionBallistic";

export interface IMagnusLeg {
  readonly hit: number;
  readonly plane: number;
  state(t: number): AutoMovieCoreMotionBallistic.IState;
}
