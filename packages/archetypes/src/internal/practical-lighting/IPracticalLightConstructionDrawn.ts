import type { AutoMovieArchetypeLight } from "../../props/household/AutoMovieArchetypeLight";
import type { PracticalLightConstructionBuilder } from "./PracticalLightConstructionBuilder";
import type { PracticalLightConstructionDimensions } from "./PracticalLightConstructionDimensions";

/**
 * A started construction: its builder and its drawn dimensions.
 */
export interface IPracticalLightConstructionDrawn<
  Id extends AutoMovieArchetypeLight.Affordance,
> {
  /**
   * The model-space builder for the selected contact ids.
   */
  builder: PracticalLightConstructionBuilder<Id>;

  /**
   * The drawn and fixed dimensions in the family's recorded units.
   */
  d: PracticalLightConstructionDimensions;
}
