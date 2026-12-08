import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import type { BedConstructionBuilder } from "./BedConstructionBuilder";
import type { BedConstructionDimensions } from "./BedConstructionDimensions";

/**
 * A started construction: its builder and its drawn dimensions.
 */
export interface IBedConstructionDrawn<
  Id extends AutoMovieArchetypeBed.Affordance,
> {
  /**
   * The model-space builder for the selected contact ids.
   */
  builder: BedConstructionBuilder<Id>;

  /**
   * The drawn and fixed dimensions in the family's recorded units.
   */
  d: BedConstructionDimensions;
}
