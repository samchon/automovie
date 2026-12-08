import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * A model's read figures, by dimension.
 */
export type LongImplementDrawFigures = Readonly<Partial<Record<LongImplementDrawDimension, number>>>;
