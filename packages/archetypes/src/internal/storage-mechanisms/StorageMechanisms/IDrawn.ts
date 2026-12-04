import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";

import type { Builder } from "./Builder";
import type { Dimensions } from "./Dimensions";

/**
 * A started construction: its builder and its drawn dimensions.
 */
export interface IDrawn<Id extends AutoMovieArchetypeStorage.Affordance> {
  /*
   * The model-space builder for the selected contact ids.
   */
  builder: Builder<Id>;

  /*
   * The drawn and fixed dimensions in the family's recorded units.
   */
  d: Dimensions;
}
