import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Affordance } from "./Affordance";
import type { Dimension } from "./Dimension";

/** Builder and admitted dimensions derived from the same draw. */
export interface IPrepareResult<Id extends Affordance> {
  /** Empty geometry builder with the saved ID, material and draw provenance. */
  builder: AutoMovieArchetypeBuilder<Id, Dimension>;

  /**
   * Applicable values from the model and dimensions admitted for the selected
   * kind.
   */
  d: Partial<Record<Dimension, number>>;
}
