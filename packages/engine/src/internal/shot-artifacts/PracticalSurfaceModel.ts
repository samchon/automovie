import type {
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

/**
 * Model facts needed to resolve a practical track's target and materials.
 */
export type PracticalSurfaceModel = Pick<
  IAutoMovieModel,
  "id" | "origin" | "skeleton"
> & {
  /**
   * The model part ids the scene can target.
   */
  parts: readonly Pick<IAutoMovieModelPart, "id">[];

  /**
   * The material ids each key can select.
   */
  materials: readonly Pick<IAutoMovieMaterial, "id">[];
};
