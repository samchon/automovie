import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMechanismMove } from "./IMechanismMove";

/** A place at rest and how it moves. */
export interface IStanding {
  readonly move: IMechanismMove;
  readonly at: IAutoMovieVector3;
}
