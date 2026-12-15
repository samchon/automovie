import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";

/**
 * The builder a double scull is assembled with.
 */
export type DoubleScullBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeDoubleScull.Affordance,
  AutoMovieArchetypeDoubleScull.Dimension
>;
