import type { IAutoMovieCompilerOwner } from "@automovie/interface";

/** The steps of a lexical scope, two for each owner. */
export function ownerPath(scope: readonly IAutoMovieCompilerOwner[]): string[] {
  return scope.flatMap(({ type, id }) => [type, id]);
}
