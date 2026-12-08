import "@automovie/engine";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";

/**
 * What draw prepares for its caller.
 */
export interface IGoalBuildDrawResult<
  Id extends AutoMovieArchetypeGoal.Affordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeGoal.Dimension>;

  /**
   * The prepared `d` this call returns.
   */
  d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;
}
