import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Each foot's toe-off roll, degrees, or each take-off ankle's dorsiflexion
 * past the unloaded limit.
 */
export type Lift = Readonly<Record<AutoMovieHumanSide, number>>;
