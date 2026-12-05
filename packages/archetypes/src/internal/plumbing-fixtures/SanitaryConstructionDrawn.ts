import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

/**
 * The drawn dimensions of one kind.
 */
export type SanitaryConstructionDrawn = Partial<Record<AutoMovieArchetypeSanitary.Dimension, number>>;
