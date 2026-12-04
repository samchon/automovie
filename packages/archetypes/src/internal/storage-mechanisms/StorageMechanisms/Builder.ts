import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";

/**
 * The model-space construction for the selected contact IDs.
 */
export type Builder<Id extends AutoMovieArchetypeStorage.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeStorage.Dimension>;
