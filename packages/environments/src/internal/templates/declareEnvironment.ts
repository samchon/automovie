import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";

/** Keep entry order and anchor path segments intact for placement. */
export function declareEnvironment(
  input: Omit<IAutoMovieEnvironmentDeclaration, "type">,
): IAutoMovieEnvironmentDeclaration {
  return { ...input, type: "environment" };
}
