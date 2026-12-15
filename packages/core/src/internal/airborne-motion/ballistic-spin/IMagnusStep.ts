import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionBallistic } from "../../../motion/trajectory/AutoMovieCoreMotionBallistic";

export interface IMagnusStep {
  readonly start: number;
  readonly width: number;
  readonly origin: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly terminal: AutoMovieCoreMotionBallistic.IState;
  readonly quadratic: IAutoMovieVector3;
  readonly cubic: IAutoMovieVector3;
}
