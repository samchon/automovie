import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

/** Read an admitted stock model for a test or checkout-only capture. */
export function requireArchetypeFixture<Model>(
  result: IAutoMovieValidation<Model, IAutoMovieArchetypeError>,
): Model {
  if (!result.success)
    throw new Error(result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"));
  return result.data;
}
