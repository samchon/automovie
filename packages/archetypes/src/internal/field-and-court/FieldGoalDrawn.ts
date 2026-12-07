import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";

/**
 * The saved goal dimensions in their local units.
 */
export type FieldGoalDrawn = Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;
