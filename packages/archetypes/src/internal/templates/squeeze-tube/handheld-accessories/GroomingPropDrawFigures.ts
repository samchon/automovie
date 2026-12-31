import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

/** Tube width or correlated razor length and mass from one selected model. */
export type GroomingPropDrawFigures = Readonly<Partial<Record<GroomingPropDrawDimension, number>>>;
