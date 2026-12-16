import type { IAutoMovieExportObservation } from "@automovie/interface";

/** Mesh-local target order and independently measured unit-channel residuals. */
export interface IGltfMorphPlan {
  /** Attribute accessors by target slot. */
  readonly attributes: Record<string, number>[];

  /** Residuals for each target in the same order. */
  readonly evidence: IAutoMovieExportObservation[][];
}
