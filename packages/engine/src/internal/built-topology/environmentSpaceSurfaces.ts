import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSurface,
} from "@automovie/interface";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";

export function environmentSpaceSurfaces(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): IAutoMovieBuiltEnvironment.ISpaceSurface[] {
  requireBuiltSpace(environment, spaceId);
  const included: string[] = builtSpaceSubtree(environment.spaces, spaceId);
  return environment.surfaces
    .filter((entry: IAutoMovieBuiltSurface): boolean =>
      included.includes(entry.space),
    )
    .map(
      (
        entry: IAutoMovieBuiltSurface,
      ): IAutoMovieBuiltEnvironment.ISpaceSurface => ({
        space: entry.space,
        surface: entry.surface.id,
        walkable: environment.walkable.includes(entry.surface.id),
      }),
    );
}
