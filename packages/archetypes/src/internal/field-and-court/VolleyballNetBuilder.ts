import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeVolleyballNet } from "../../sport/court/AutoMovieArchetypeVolleyballNet";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/**
 * The builder for this field or court apparatus.
 */
export type VolleyballNetBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;
