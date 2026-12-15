import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/land/AutoMovieArchetypeTransitBus";

/** Archetype construction with the bus's contact ids and seating fit. */
export type TransitBusBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeTransitBus.Affordance,
  AutoMovieArchetypeTransitBus.Dimension
>;
