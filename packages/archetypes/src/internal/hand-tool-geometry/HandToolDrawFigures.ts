import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/**
 * Correlated overall length, blade length and width, and mass of one table
 * knife.
 */
export type HandToolDrawFigures = Readonly<Partial<Record<HandToolDrawDimension, number>>>;
