import type { AutoMovieArchetypeAppliance } from "../../../architecture/AutoMovieArchetypeAppliance";

/**
 * The drawn dimensions of one kind.
 */
export type Drawn = Partial<Record<AutoMovieArchetypeAppliance.Dimension, number>>;
