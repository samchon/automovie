import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeTray } from "../../../props/AutoMovieArchetypeTray";

/**
 * The model-space construction for the selected contact IDs.
 */
export type Builder<Id extends AutoMovieArchetypeTray.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeTray.Dimension>;
