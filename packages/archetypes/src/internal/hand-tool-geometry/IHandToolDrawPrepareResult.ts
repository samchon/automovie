import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { HandToolDrawAffordance } from "./HandToolDrawAffordance";
import type { HandToolDrawBands } from "./HandToolDrawBands";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawFigures } from "./HandToolDrawFigures";
import type { HandToolDrawKind } from "./HandToolDrawKind";

/** Admitted measurements and ready builder carrying the same draw provenance. */
export interface IHandToolDrawPrepareResult<
  Kind extends HandToolDrawKind,
  Id extends HandToolDrawAffordance,
> {
  /** Empty tool builder with scene identity, material and the adopted draw. */
  builder: AutoMovieArchetypeBuilder<Id, HandToolDrawDimension>;

  /**
   * Dimensions supplied by the kind's bands, each present, and by the
   * selected catalogue row.
   */
  d: AutoMovieArchetypeDrawSession.Dimensions<HandToolDrawBands[Kind]> & HandToolDrawFigures;
}
