import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { WornPropDrawAffordance } from "./WornPropDrawAffordance";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";

/**
 * Prepared geometry builder and complete admitted measure record from one
 * draw.
 */
export interface IWornPropDrawPrepareResult<Id extends WornPropDrawAffordance> {
  /** Empty wearable builder carrying the scene ID and shared draw provenance. */
  builder: AutoMovieArchetypeBuilder<Id, WornPropDrawDimension>;

  /** Complete finite width, depth, height and mass used by the named producer. */
  d: Record<WornPropDrawDimension, number>;
}
