import type { IAutoMovieEnvironmentTerrain } from "@automovie/interface";

/** Keep the stated relief, surface and plantings in their own frame. */
export function declareEnvironmentTerrain(
  input: Omit<IAutoMovieEnvironmentTerrain, "type">,
): IAutoMovieEnvironmentTerrain {
  return { ...input, type: "terrain" };
}
