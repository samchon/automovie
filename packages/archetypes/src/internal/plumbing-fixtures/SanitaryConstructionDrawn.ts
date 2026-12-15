import type { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";

/**
 * The drawn dimensions of one kind.
 */
export type SanitaryConstructionDrawn = Partial<Record<AutoMovieArchetypeSanitary.Dimension, number>>;
