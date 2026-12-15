import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBall } from "../../sport/equipment/AutoMovieArchetypeBall";

/**
 * What draw prepares for its caller.
 */
export interface IBallBuildDrawResult<
  Id extends AutoMovieArchetypeBall.Affordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeBall.Dimension>;

  /**
   * The prepared `d` this call returns.
   */
  d: Partial<Record<AutoMovieArchetypeBall.Dimension, number>>;
}
