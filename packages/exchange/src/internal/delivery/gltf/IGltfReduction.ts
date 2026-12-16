import type {
  IAutoMovieExportObservation,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IGltfGeometry } from "./IGltfGeometry";

/** Evidence for one palette on a placed mesh, isolated from unrelated skin losses. */
export interface IGltfReduction {
  /** Original joint coefficients and palette. */
  readonly source: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin;
  /** Signed packed minus original coefficient per source slot. */
  readonly differences: Float64Array;
  /** Joint node numbers, ordered like source.joints. */
  readonly joints: readonly number[];
  /** Packed destination inverse binds, including the mesh placement. */
  readonly inverse: Float32Array;
  /** The skinned node, used to find the current morph weights. */
  readonly node: number;
  /** Narrowed base positions, target correspondence and emitted coefficient banks. */
  readonly geometry: IGltfGeometry;
  /** Coefficient and mass observations followed by the worst tested spatial change. */
  readonly evidence: IAutoMovieExportObservation[];
}
