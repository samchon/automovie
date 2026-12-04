import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Affordance } from "./Affordance";
import type { Dimension } from "./Dimension";

/**
 * What prepare prepares for its caller.
 */
export interface IPrepareResult<Id extends Affordance> {
  /*
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, Dimension>;

  /*
   * The prepared `d` this call returns.
   */
  d: Partial<Record<Dimension, number>>;
}
