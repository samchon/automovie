import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieCoreMotionChainWave } from "./IAutoMovieCoreMotionChainWave";

/** Hirose's serpenoid curve, as a snake undulates over ground. */
export interface IAutoMovieCoreMotionChainWaveSerpenoid
  extends IAutoMovieCoreMotionChainWave.IBase {
  /** Selects a serpenoid wave. */
  type: "serpenoid";

  /** The sideways direction in the chain's frame, unit, square to +Z. */
  plane: IAutoMovieVector3;

  /** The winding angle, the greatest angle from the line ahead, degrees. */
  winding: number;

  /** A steady curvature that turns the snake, one over metres; 0 absent. */
  bias?: number;
}
