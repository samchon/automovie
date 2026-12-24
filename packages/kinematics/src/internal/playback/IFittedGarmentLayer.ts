import type {
  IAutoMovieGarmentTopology,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/** A fitted layer with its physical particles, and the wearer that it was fitted on. */
export interface IFittedGarmentLayer {
  readonly layer: IAutoMovieModelProducts.ILayer;
  readonly topology: IAutoMovieGarmentTopology;
  readonly rest: NonNullable<IAutoMovieModelProducts.ILayer["rest"]>;
  readonly joints: IAutoMovieModelProducts["wearer"]["joints"];
  /** Bone frames of the wearer at bind rest. Absent in any other stance. */
  readonly frames: IAutoMovieModelProducts["wearer"]["frames"];
  /** Ids of the dressing's layers under this one, from the skin outward. */
  readonly inner: readonly string[];
  /** Smallest clearance of any layer of the dressing. */
  readonly nearest: number;
}
