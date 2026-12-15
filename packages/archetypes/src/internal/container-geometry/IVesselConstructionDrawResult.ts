import type { AutoMovieArchetypeVessel } from "../../props/container/AutoMovieArchetypeVessel";
import type { VesselConstructionBuilder } from "./VesselConstructionBuilder";
import type { VesselConstructionDrawContact } from "./VesselConstructionDrawContact";

/**
 * What draw prepares for its caller.
 */
export interface IVesselConstructionDrawResult<
  Id extends AutoMovieArchetypeVessel.Affordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: VesselConstructionBuilder<Id | VesselConstructionDrawContact>;

  /**
   * The prepared `d` this call returns.
   */
  d: Record<AutoMovieArchetypeVessel.Dimension, number>;
}
