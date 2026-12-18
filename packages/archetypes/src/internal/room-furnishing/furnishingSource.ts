import type {
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModel,
} from "@automovie/interface";

import { declareModelSource } from "../environment-declaration/declareModelSource";

/** A finished model or model source as the source of a piece. */
export function furnishingSource(
  model: IAutoMovieModel | IAutoMovieEnvironmentModelSource,
): IAutoMovieEnvironmentModelSource {
  return declareModelSource(model);
}
