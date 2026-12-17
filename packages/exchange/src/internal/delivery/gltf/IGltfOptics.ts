import type { AutoMovieExportMetric } from "@automovie/interface";

/** A resolved optical binding shared by snapshots and animation packing. */
export interface IGltfOptics {
  /** Primary target in the resulting document. */
  readonly pointer: string;
  /** Secondary target of a coupled spot transition. */
  readonly inner?: string;
  /** Local error quantity of the evaluated values. */
  readonly metric: AutoMovieExportMetric;
  /** Evaluated width, including a derived spot inner angle. */
  readonly width: 1 | 2 | 3;
  /** Validate the detached source row and expand coupled parameters in place. */
  readonly prepare: (value: number[]) => boolean;
  /** Write this property into the current snapshot without resetting siblings. */
  readonly apply: (value: number[]) => void;
}
