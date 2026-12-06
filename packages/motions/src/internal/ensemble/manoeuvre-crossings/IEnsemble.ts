import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import type { IMember as IManoeuvreCrossingsMember } from "./IMember";

/**
 * What the check reads of the ensemble: its id and its members.
 */
export interface IEnsemble {
  /**
   * The ensemble's input, for its id.
   */
  input: Pick<IAutoMovieMotionHumanEnsemble.IEnsemble["input"], "id">;

  /**
   * The members, by index.
   */
  members: readonly IManoeuvreCrossingsMember[];
}
