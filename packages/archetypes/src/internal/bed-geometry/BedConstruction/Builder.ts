import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBed } from "../../../furniture/AutoMovieArchetypeBed";

/**
 * The model-space construction for the selected contact IDs.
 */
export type Builder<Id extends AutoMovieArchetypeBed.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeBed.Dimension>;
