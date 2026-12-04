import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCannon } from "../../../weapons/AutoMovieArchetypeCannon";

/**
 * A cannon under construction.
 */
export type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
>;
