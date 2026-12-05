import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import type { AutoMovieArchetypeTennisNet } from "../../sport/AutoMovieArchetypeTennisNet";

/**
 * The builder for this field or court apparatus.
 */
export type TennisNetBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
