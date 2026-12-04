import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeLongGun } from "../../../weapons/AutoMovieArchetypeLongGun";

/**
 * A long gun under construction.
 */
export type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
>;
