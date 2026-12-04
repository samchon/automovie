import type { Dimension } from "./Dimension";

/**
 * Correlated overall length, blade length and width, and mass of one table
 * knife.
 */
export type Figures = Readonly<Partial<Record<Dimension, number>>>;
