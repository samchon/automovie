import type { AutoMovieArchetypeTray } from "../../../props/AutoMovieArchetypeTray";

import type { Builder } from "./Builder";

/**
 * What draw prepares for its caller.
 */
export interface IDrawResult<Id extends AutoMovieArchetypeTray.Affordance> {
  /*
   * The prepared `builder` this call returns.
   */
  builder: Builder<Id | "inside">;

  /*
   * The prepared `d` this call returns.
   */
  d: Record<AutoMovieArchetypeTray.Dimension, number>;
}
