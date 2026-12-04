import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

import type { IState } from "./IState";

/**
 * One complete model emitted from the achieved state.
 */
export interface ISample<
  Id extends string,
  Dimension extends string,
> extends IState {
  /*
   * Posed model; root placement is already included.
   */
  animal: AutoMovieArchetype<Id, Dimension>;
}
