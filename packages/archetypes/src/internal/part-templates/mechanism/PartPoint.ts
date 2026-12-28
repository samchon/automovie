import type { PartMeasure } from "./PartMeasure";

/** A place `[x, y, z]` in the frame of the whole model at rest, metres. */
export type PartPoint = readonly [PartMeasure, PartMeasure, PartMeasure];
