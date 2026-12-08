import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";

import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

export function environmentSpaceBoundaries(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): IAutoMovieBuiltBoundary[] {
  requireBuiltSpace(environment, spaceId);
  return environment.boundaries.filter(
    (boundary: IAutoMovieBuiltBoundary): boolean =>
      boundary.spaces.includes(spaceId),
  );
}
