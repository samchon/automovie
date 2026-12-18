import type {
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModel,
} from "@automovie/interface";

/** A finished model as the source of a piece. */
export function furnishingSource(
  model: IAutoMovieModel,
): IAutoMovieEnvironmentModelSource {
  return { type: "compiled", model };
}
