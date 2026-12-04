import type { Dimension } from "./Dimension";

/** Tube width or correlated razor length and mass from one selected model. */
export type Figures = Readonly<Partial<Record<Dimension, number>>>;
