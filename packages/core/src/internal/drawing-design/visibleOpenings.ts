import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
} from "@automovie/interface";

export function visibleOpenings(
  environment: IAutoMovieBuiltEnvironment,
  spaces: ReadonlySet<string> | null,
): readonly IAutoMovieBuiltOpening[] {
  if (spaces === null) return environment.openings;
  const boundaries = new Set(
    environment.boundaries
      .filter((boundary) => boundary.spaces.some((space) => spaces.has(space)))
      .map((boundary) => boundary.id),
  );
  return environment.openings.filter((opening) =>
    boundaries.has(opening.boundary),
  );
}
