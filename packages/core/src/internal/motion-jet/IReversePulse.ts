import { AutoMovieCoreMotionBallistic } from "../../motion/AutoMovieCoreMotionBallistic";
import type { IAxialState } from "./IAxialState";

export interface IReversePulse {
  begin: number;
  cutoff: number;
  position: number;
  powered: (seconds: number) => IAxialState;
  stroke: number;
  sign: number;
  glideAt: (seconds: number) => AutoMovieCoreMotionBallistic.ICoast;
}
