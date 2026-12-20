import type { IAutoMovieCompilerOwner, IAutoMovieDeclaration } from "@automovie/interface";

export function collectionKey(
  type: IAutoMovieDeclaration["type"],
  scope: readonly IAutoMovieCompilerOwner[] = [],
): string {
  return JSON.stringify([type, ...scope.map((owner: IAutoMovieCompilerOwner): string[] => [owner.type, owner.id])]);
}
