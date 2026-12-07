import type { IAutoMovieModel, IAutoMoviePropSpec } from "@automovie/interface";

/**
 * Register a rigid model carrying a staged prop affordance.
 */
export function liftProp(model: IAutoMovieModel): IAutoMoviePropSpec {
  return { node: model.id, model, articulation: null };
}
