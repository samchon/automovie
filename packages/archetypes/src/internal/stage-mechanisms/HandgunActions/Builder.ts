import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeHandgun } from "../../../weapons/AutoMovieArchetypeHandgun";

/**
 * A handgun under construction.
 */
export type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeHandgun.Affordance,
  AutoMovieArchetypeHandgun.Dimension
>;
