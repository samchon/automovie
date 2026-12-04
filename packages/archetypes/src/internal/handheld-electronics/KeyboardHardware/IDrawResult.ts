import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { DrawContact } from "./DrawContact";
import type { Dimension } from "./Dimension";

/**
 * What draw prepares for its caller.
 */
export interface IDrawResult<Id extends string> {
  /*
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<DrawContact | Id, Dimension>;

  /*
   * The prepared `d` this call returns.
   */
  d: Record<Dimension, number>;
}
