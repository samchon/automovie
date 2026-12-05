import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { LongImplementDrawAffordance } from "./LongImplementDrawAffordance";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * What prepare prepares for its caller.
 */
export interface ILongImplementDrawPrepareResult<Id extends LongImplementDrawAffordance> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, LongImplementDrawDimension>;

  /**
   * The prepared `d` this call returns.
   */
  d: Partial<Record<LongImplementDrawDimension, number>>;
}
