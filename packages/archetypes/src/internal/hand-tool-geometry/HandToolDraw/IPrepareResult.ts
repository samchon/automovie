import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Affordance } from "./Affordance";
import type { Dimension } from "./Dimension";

/** Admitted measurements and ready builder carrying the same draw provenance. */
export interface IPrepareResult<Id extends Affordance> {
  /** Empty tool builder with scene identity, material and the adopted draw. */
  builder: AutoMovieArchetypeBuilder<Id, Dimension>;

  /** Dimensions supplied by applicable bands and the selected catalogue row. */
  d: Partial<Record<Dimension, number>>;
}
