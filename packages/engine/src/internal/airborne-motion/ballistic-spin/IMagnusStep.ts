import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../../motion/AutoMovieEngineMotionBallistic";

export interface IMagnusStep {
  readonly start: number;
  readonly width: number;
  readonly origin: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly terminal: AutoMovieEngineMotionBallistic.IState;
  readonly quadratic: IAutoMovieVector3;
  readonly cubic: IAutoMovieVector3;
}
