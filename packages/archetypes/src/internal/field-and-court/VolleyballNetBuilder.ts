import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import type { AutoMovieArchetypeVolleyballNet } from "../../sport/court/AutoMovieArchetypeVolleyballNet";

/**
 * The builder for this field or court apparatus.
 */
export type VolleyballNetBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
