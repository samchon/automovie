import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeSanitary } from "../../../architecture/AutoMovieArchetypeSanitary";

/**
 * The builder every kind's construction fills.
 */
export type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeSanitary.Affordance,
  AutoMovieArchetypeSanitary.Dimension
>;
