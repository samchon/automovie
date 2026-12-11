import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Read an admitted stock model for a test or checkout-only capture. */
export function requireArchetypeFixture<Model>(
  result: AutoMovieArchetype.IAdmission<Model>,
): Model {
  if (!result.success)
    throw new Error(result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"));
  return result.value;
}
