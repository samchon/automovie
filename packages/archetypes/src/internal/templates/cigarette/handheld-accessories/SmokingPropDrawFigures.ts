import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";

/**
 * A model's read figures, by dimension.
 */
export type SmokingPropDrawFigures = Readonly<Partial<Record<SmokingPropDrawDimension, number>>>;
