import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtSpaceSubtree } from "./builtSpaceSubtree";
import { prepareBuiltSpaceContainment } from "./prepareBuiltSpaceContainment";
import { requireBuiltSpace } from "./requireBuiltSpace";

/**
 * Prepare containment in a fixed logical space and its descendants; an
 * undeclared space id throws.
 */
export function prepareEnvironmentContainsPoint(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): (point: IAutoMovieVector3) => boolean {
  requireBuiltSpace(environment, spaceId);
  const included: string[] = builtSpaceSubtree(environment.spaces, spaceId);
  const contains = environment.spaces
    .filter((space) => included.includes(space.id))
    .map(prepareBuiltSpaceContainment);
  return (point) => contains.some((read) => read(point));
}
