import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeTennisNet } from "../../sport/court/AutoMovieArchetypeTennisNet";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/**
 * The builder for this field or court apparatus.
 */
export type TennisNetBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
