import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";

/**
 * The drawn dimensions of one kind.
 */
export type ApplianceConstructionDrawn = Partial<Record<AutoMovieArchetypeAppliance.Dimension, number>>;
