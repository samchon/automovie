import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { SmokingPropDrawAffordance } from "./SmokingPropDrawAffordance";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";

/**
 * What prepare prepares for its caller.
 */
export interface ISmokingPropDrawPrepareResult<
  Id extends SmokingPropDrawAffordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, SmokingPropDrawDimension>;

  /**
   * The prepared `d` this call returns.
   */
  d: Partial<Record<SmokingPropDrawDimension, number>>;
}
