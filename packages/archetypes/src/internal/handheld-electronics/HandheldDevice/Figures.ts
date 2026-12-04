import type { Dimension } from "./Dimension";

/**
 * Finite case dimensions and mass supplied by one catalogue entry, in the
 * producer's units.
 */
export type Figures = Readonly<Partial<Record<Dimension, number>>>;
