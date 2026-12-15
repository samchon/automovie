import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";

/**
 * The model-space construction for the selected contact IDs.
 */
export type MobilityAidConstructionBuilder<Id extends AutoMovieArchetypeMobilityAid.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeMobilityAid.Dimension>;
