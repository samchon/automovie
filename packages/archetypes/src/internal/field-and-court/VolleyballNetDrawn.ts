import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/**
 * The saved goal dimensions in their local units.
 */
export type VolleyballNetDrawn = Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;
