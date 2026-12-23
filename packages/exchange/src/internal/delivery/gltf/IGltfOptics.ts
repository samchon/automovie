import type { AutoMovieExportMetric } from "@automovie/interface";

import type { IGltfOutput } from "./IGltfOutput";

/** A resolved optical binding shared by snapshots and animation packing. */
export interface IGltfOptics {
  /** Properties in the resulting document that share the clock of one source value. */
  readonly outputs: readonly IGltfOutput[];
  /** Local error quantity of the evaluated values. */
  readonly metric: AutoMovieExportMetric;
  /** Evaluated width, including a derived spot inner angle. */
  readonly width: 1 | 2 | 3;
  /** Write this property into the current snapshot without resetting siblings. */
  readonly apply: (value: number[]) => void;
}
