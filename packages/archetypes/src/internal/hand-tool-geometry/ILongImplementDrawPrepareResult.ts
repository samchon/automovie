import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { LongImplementDrawAffordance } from "./LongImplementDrawAffordance";
import type { LongImplementDrawBands } from "./LongImplementDrawBands";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawFigures } from "./LongImplementDrawFigures";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/**
 * What prepare prepares for its caller.
 */
export interface ILongImplementDrawPrepareResult<
  Kind extends LongImplementDrawKind,
  Id extends LongImplementDrawAffordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<Id, LongImplementDrawDimension>;

  /**
   * The kind's drawn dimensions, each its bands give present, and the
   * selected model's figures.
   */
  d: AutoMovieArchetypeDrawSession.Dimensions<LongImplementDrawBands[Kind]> & LongImplementDrawFigures;
}
