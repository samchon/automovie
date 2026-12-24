import type { IMeasureBounds } from "./IMeasureBounds";

/** Bounds of which is asked whether a measure keeps them. */
export interface IMeasureQuestion extends IMeasureBounds {
  /** How far beyond them still counts, in the unit of the measure. */
  readonly tolerance: number;
}
