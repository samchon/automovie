import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

/**
 * The builder every kind's construction fills.
 */
export type ApplianceConstructionBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeAppliance.Affordance,
  AutoMovieArchetypeAppliance.Dimension
>;
