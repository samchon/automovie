import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/**
 * The saved goal dimensions in their local units.
 */
export type TennisNetDrawn = Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;
