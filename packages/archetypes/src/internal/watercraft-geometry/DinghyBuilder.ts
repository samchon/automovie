import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDinghy } from "../../vehicles/water/AutoMovieArchetypeDinghy";

/**
 * The builder a dinghy is assembled with.
 */
export type DinghyBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeDinghy.Affordance,
  AutoMovieArchetypeDinghy.Dimension
>;
