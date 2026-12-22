import type { IAutoMovieGarmentTopology, IAutoMovieModelProducts } from "@automovie/interface";

/** A fitted layer with its physical particles, and the wearer that it was fitted on. */
export interface IFittedGarmentLayer {
  readonly layer: IAutoMovieModelProducts.ILayer;
  readonly topology: IAutoMovieGarmentTopology;
  readonly rest: NonNullable<IAutoMovieModelProducts.ILayer["rest"]>;
  readonly joints: IAutoMovieModelProducts["wearer"]["joints"];
}
