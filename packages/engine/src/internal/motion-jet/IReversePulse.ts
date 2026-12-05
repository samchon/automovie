import { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

import type { IAxialState } from "./IAxialState";

export interface IReversePulse {
  begin: number;
  cutoff: number;
  position: number;
  powered: (seconds: number) => IAxialState;
  stroke: number;
  sign: number;
  glideAt: (seconds: number) => AutoMovieEngineMotionBallistic.ICoast;
}
