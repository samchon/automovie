import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
} from "@automovie/interface";

/**
 * The first logical space one id names, or a thrown `Error` naming both the
 * environment and the missing id.
 */
export function requireBuiltSpace(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): IAutoMovieBuiltSpace {
  const space: IAutoMovieBuiltSpace | undefined = environment.spaces.find(
    (candidate: IAutoMovieBuiltSpace): boolean => candidate.id === spaceId,
  );
  if (space === undefined)
    throw new Error(
      `built environment "${environment.id}" has no logical space "${spaceId}"`,
    );
  return space;
}
