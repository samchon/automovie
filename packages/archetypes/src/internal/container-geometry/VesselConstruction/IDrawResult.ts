import type { AutoMovieArchetypeVessel } from "../../../props/AutoMovieArchetypeVessel";

import type { Builder } from "./Builder";
import type { DrawContact } from "./DrawContact";

/**
 * What draw prepares for its caller.
 */
export interface IDrawResult<Id extends AutoMovieArchetypeVessel.Affordance> {
  /*
   * The prepared `builder` this call returns.
   */
  builder: Builder<Id | DrawContact>;

  /*
   * The prepared `d` this call returns.
   */
  d: Record<AutoMovieArchetypeVessel.Dimension, number>;
}
