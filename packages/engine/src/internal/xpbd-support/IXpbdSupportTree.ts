import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

export interface IXpbdSupportTree {
  readonly origin: IAutoMovieVector3;
  readonly places: readonly (number | undefined)[];
  readonly states: readonly Pick<AutoMovieEngineXpbdArticulation.IState, "body">[];
}
