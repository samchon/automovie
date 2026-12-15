import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeVessel } from "../../props/container/AutoMovieArchetypeVessel";

/**
 * The model-space construction for the selected contact IDs.
 */
export type VesselConstructionBuilder<Id extends AutoMovieArchetypeVessel.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeVessel.Dimension>;
