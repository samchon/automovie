import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeFieldGoal } from "../../sport/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";

/**
 * The builder for this field or court apparatus.
 */
export type FieldGoalBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
