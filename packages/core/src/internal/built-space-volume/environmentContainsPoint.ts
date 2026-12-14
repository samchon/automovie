import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtSpaceContainsPoint } from "./builtSpaceContainsPoint";
import { builtSpaceSubtree } from "./builtSpaceSubtree";
import { requireBuiltSpace } from "./requireBuiltSpace";

export function environmentContainsPoint(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
  point: IAutoMovieVector3,
): boolean {
  requireBuiltSpace(environment, spaceId);
  const included: string[] = builtSpaceSubtree(environment.spaces, spaceId);
  return environment.spaces.some(
    (space: IAutoMovieBuiltSpace): boolean =>
      included.includes(space.id) && builtSpaceContainsPoint(space, point),
  );
}
