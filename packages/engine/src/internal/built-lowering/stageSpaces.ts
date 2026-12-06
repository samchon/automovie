import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltSurface,
  IAutoMovieSpace,
  IAutoMovieSurface,
} from "@automovie/interface";

/*
 * One stage space per logical space, carrying its own support patches.
 */
export function stageSpaces(
  environment: IAutoMovieBuiltEnvironment,
): IAutoMovieSpace[] {
  const placeOf = (space: string): number =>
    environment.spaces.findIndex(
      (candidate: IAutoMovieBuiltSpace): boolean => candidate.id === space,
    );
  const surfaces: IAutoMovieSurface[][] = environment.spaces.map(
    (): IAutoMovieSurface[] => [],
  );
  const walkable: string[][] = environment.spaces.map((): string[] => []);
  for (const entry of environment.surfaces)
    surfaces[placeOf(entry.space)]?.push(entry.surface);
  for (const id of environment.walkable) {
    const owner: IAutoMovieBuiltSurface | undefined = environment.surfaces.find(
      (entry: IAutoMovieBuiltSurface): boolean => entry.surface.id === id,
    );
    if (owner === undefined) continue;
    walkable[placeOf(owner.space)]?.push(id);
  }
  return environment.spaces.map(
    (space: IAutoMovieBuiltSpace, place: number): IAutoMovieSpace => ({
      id: `${environment.id}/${space.id}`,
      surfaces: surfaces[place]!,
      walkable: walkable[place]!,
    }),
  );
}
