import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IRelationMiss } from "./IRelationMiss";

/** Where a relation misses the most of all the poses it was read at. */
export interface IRelationWorst {
  readonly miss: IRelationMiss;
  readonly at: IAutoMovieModelReader.IState;
}
