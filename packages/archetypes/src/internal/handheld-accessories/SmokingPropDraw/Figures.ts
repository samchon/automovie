import type { Dimension } from "./Dimension";

/**
 * A model's read figures, by dimension.
 */
export type Figures = Readonly<Partial<Record<Dimension, number>>>;
