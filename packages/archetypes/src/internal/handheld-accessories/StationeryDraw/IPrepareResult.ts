import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Affordance } from "./Affordance";
import type { Dimension } from "./Dimension";

/**
 * The applicable admitted dimensions and a builder carrying the same draw
 * provenance.
 */
export interface IPrepareResult<Id extends Affordance> {
  /** Model builder initialized with the owner's recorded dimensions. */
  builder: AutoMovieArchetypeBuilder<Id, Dimension>;

  /** Admitted dimensions supplied by that kind's bands and selected model. */
  d: Partial<Record<Dimension, number>>;
}
