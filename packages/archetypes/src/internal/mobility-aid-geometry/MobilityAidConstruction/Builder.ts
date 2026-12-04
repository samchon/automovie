import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeMobilityAid } from "../../../props/AutoMovieArchetypeMobilityAid";

/**
 * The model-space construction for the selected contact IDs.
 */
export type Builder<Id extends AutoMovieArchetypeMobilityAid.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeMobilityAid.Dimension>;
