import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";

/**
 * The builder every construction fills.
 */
export type CareBedConstructionBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeBed.Affordance,
  AutoMovieArchetypeBed.Dimension
>;
