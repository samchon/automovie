import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import type { AutoMovieArchetypeTennisNet } from "../../sport/court/AutoMovieArchetypeTennisNet";

/**
 * The builder for this field or court apparatus.
 */
export type TennisNetBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
