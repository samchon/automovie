import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";

/** Read an admitted stock model for a capture or a motion test. */
export function requireArchetypeFixture<Model>(
  result: IAutoMovieResult.ISuccess<Model, IAutoMovieArchetypeError>
    | IAutoMovieResult.IFailure<unknown, IAutoMovieArchetypeError>,
): Model {
  if (!result.success)
    throw new Error(result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"));
  return result.value;
}
