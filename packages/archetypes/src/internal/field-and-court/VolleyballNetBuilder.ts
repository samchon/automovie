import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import type { AutoMovieArchetypeVolleyballNet } from "../../sport/AutoMovieArchetypeVolleyballNet";

/**
 * The builder for this field or court apparatus.
 */
export type VolleyballNetBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
