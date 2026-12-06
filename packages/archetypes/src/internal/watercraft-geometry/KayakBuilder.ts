import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeKayak } from "../../vehicles/AutoMovieArchetypeKayak";

/**
 * The builder a kayak is assembled with.
 */
export type KayakBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeKayak.Affordance,
  AutoMovieArchetypeKayak.Dimension
>;
