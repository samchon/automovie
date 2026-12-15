import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";
import type { MobilityAidConstructionBuilder } from "./MobilityAidConstructionBuilder";
import type { MobilityAidConstructionDimensions } from "./MobilityAidConstructionDimensions";

/**
 * A started construction: its builder and its drawn dimensions.
 */
export interface IMobilityAidConstructionDrawn<
  Id extends AutoMovieArchetypeMobilityAid.Affordance,
> {
  /**
   * The model-space builder for the selected contact ids.
   */
  builder: MobilityAidConstructionBuilder<Id>;

  /**
   * The drawn and fixed dimensions in the family's recorded units.
   */
  d: MobilityAidConstructionDimensions;
}
