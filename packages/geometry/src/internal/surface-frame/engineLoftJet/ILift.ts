import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IControls } from "./IControls";

/** Lift controls, with identical x/z blocks for the spline reader. */
export interface ILift extends IControls {
  /** Normal direction and its first two station derivatives. */
  directions: AutoMovieVector3Tuple[];
}
