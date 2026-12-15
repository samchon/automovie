import "@automovie/core";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStick } from "../../sport/equipment/AutoMovieArchetypeStick";

/**
 * What draw prepares for its caller.
 */
export interface IStickBuildDrawResult<
  Id extends AutoMovieArchetypeStick.Affordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeStick.Dimension>;

  /**
   * The prepared `d` this call returns.
   */
  d: Partial<Record<AutoMovieArchetypeStick.Dimension, number>>;
}
