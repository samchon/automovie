import type { IMeasureBound } from "./IMeasureBound";

/** What a measure may be at least and at most. */
export interface IMeasureBounds {
  /** The lower bound, or `null` when there is none. */
  readonly least: IMeasureBound | null;

  /** The upper bound, or `null` when there is none. */
  readonly most: IMeasureBound | null;
}
