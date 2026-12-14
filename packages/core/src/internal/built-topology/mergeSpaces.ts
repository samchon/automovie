import type { IAutoMovieSpace, IAutoMovieSurface } from "@automovie/interface";

export function mergeSpaces(
  id: string,
  spaces: readonly IAutoMovieSpace[],
): IAutoMovieSpace {
  return {
    id,
    surfaces: spaces.flatMap(
      (space: IAutoMovieSpace): IAutoMovieSurface[] => space.surfaces,
    ),
    walkable: spaces.flatMap(
      (space: IAutoMovieSpace): string[] => space.walkable,
    ),
  };
}
