import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStop } from "./IStop";

/**
 * A straight piece of the route between two stops.
 */
export interface IPiece {
  from: IStop;
  to: IStop;
  step: IAutoMovieVector3;
  square: number;
}
