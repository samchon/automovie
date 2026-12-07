import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

/**
 * The builder every kind's construction fills.
 */
export type ApplianceConstructionBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeAppliance.Affordance,
  AutoMovieArchetypeAppliance.Dimension
>;
