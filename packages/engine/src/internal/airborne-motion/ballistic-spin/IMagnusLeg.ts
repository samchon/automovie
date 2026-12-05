import type { AutoMovieEngineMotionBallistic } from "../../../motion/AutoMovieEngineMotionBallistic";

export interface IMagnusLeg {
  readonly hit: number;
  readonly plane: number;
  state(t: number): AutoMovieEngineMotionBallistic.IState;
}
