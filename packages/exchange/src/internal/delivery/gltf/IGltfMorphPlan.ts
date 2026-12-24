import type { IAutoMovieExportObservation } from "@automovie/interface";

/** Mesh-local target order and independently measured unit-channel residuals. */
export interface IGltfMorphPlan {
  /** Attribute accessors by target slot. */
  readonly attributes: Record<string, number>[];

  /** Residuals for each target in the same order. */
  readonly evidence: IAutoMovieExportObservation[][];

  /** Slots whose target the mesh cannot take. They are written without any change. */
  readonly lost: ReadonlySet<number>;
}
