import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Affordance } from "./Affordance";
import type { Dimension } from "./Dimension";

/**
 * Prepared geometry builder and complete admitted measure record from one
 * draw.
 */
export interface IPrepareResult<Id extends Affordance> {
  /** Empty wearable builder carrying the scene ID and shared draw provenance. */
  builder: AutoMovieArchetypeBuilder<Id, Dimension>;

  /** Complete finite width, depth, height and mass used by the named producer. */
  d: Record<Dimension, number>;
}
