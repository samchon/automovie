import type {
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
} from "@automovie/interface";

import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

export function environmentBuildingOfSpace(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): string {
  requireBuiltSpace(environment, spaceId);
  const visited: string[] = [];
  let current: string | null | undefined = spaceId;
  while (
    current !== null &&
    current !== undefined &&
    !visited.includes(current)
  ) {
    const here: string = current;
    const owner: IAutoMovieBuildingUnit | undefined =
      environment.buildings.find(
        (building: IAutoMovieBuildingUnit): boolean => building.space === here,
      );
    if (owner !== undefined) return owner.id;
    visited.push(here);
    current = environment.spaces.find(
      (space: IAutoMovieBuiltSpace): boolean => space.id === here,
    )?.parent;
  }
  throw new Error(
    `built environment "${environment.id}" has no building unit owning logical space "${spaceId}"`,
  );
}
