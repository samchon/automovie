import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { HandToolDrawAffordance } from "./HandToolDrawAffordance";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/** Admitted measurements and ready builder carrying the same draw provenance. */
export interface IHandToolDrawPrepareResult<Id extends HandToolDrawAffordance> {
  /** Empty tool builder with scene identity, material and the adopted draw. */
  builder: AutoMovieArchetypeBuilder<Id, HandToolDrawDimension>;

  /** Dimensions supplied by applicable bands and the selected catalogue row. */
  d: Partial<Record<HandToolDrawDimension, number>>;
}
