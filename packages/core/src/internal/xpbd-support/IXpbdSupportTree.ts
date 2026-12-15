import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";

export interface IXpbdSupportTree {
  readonly origin: IAutoMovieVector3;
  readonly places: readonly (number | undefined)[];
  readonly states: readonly Pick<AutoMovieCoreXpbdArticulation.IState, "body">[];
}
