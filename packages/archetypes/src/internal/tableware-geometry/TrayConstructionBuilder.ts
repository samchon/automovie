import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";

/**
 * The model-space construction for the selected contact IDs.
 */
export type TrayConstructionBuilder<Id extends AutoMovieArchetypeTray.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeTray.Dimension>;
