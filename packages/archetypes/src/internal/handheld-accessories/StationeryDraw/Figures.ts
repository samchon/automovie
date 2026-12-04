import type { Dimension } from "./Dimension";

/** One clipboard model's correlated numbers in the declared dimension units. */
export type Figures = Readonly<Partial<Record<Dimension, number>>>;
