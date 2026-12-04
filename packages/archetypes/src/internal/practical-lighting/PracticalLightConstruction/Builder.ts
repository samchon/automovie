import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeLight } from "../../../props/AutoMovieArchetypeLight";

/**
 * The model-space construction for the selected contact IDs.
 */
export type Builder<Id extends AutoMovieArchetypeLight.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeLight.Dimension>;
