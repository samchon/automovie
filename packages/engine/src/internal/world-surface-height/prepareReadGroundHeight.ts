import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareSurfaceContainsPoint } from "./prepareSurfaceContainsPoint";
import { prepareWorldSurfaceHeight } from "./prepareWorldSurfaceHeight";

/**
 * Prepare the height of the selected world terrain, null for absent support.
 */
export function prepareReadGroundHeight(
  surfaces: readonly IAutoMovieWorldSurface[],
): (point: IAutoMovieGroundQueryPoint) => number | null {
  const readers: readonly {
    contains: (point: IAutoMovieGroundQueryPoint) => boolean;
    height: (point: IAutoMovieGroundQueryPoint) => number;
  }[] = surfaces.map(
    (
      surface: IAutoMovieWorldSurface,
    ): {
      contains: (point: IAutoMovieGroundQueryPoint) => boolean;
      height: (point: IAutoMovieGroundQueryPoint) => number;
    } => ({
      contains: prepareSurfaceContainsPoint(surface.polygon),
      height: prepareWorldSurfaceHeight(surface),
    }),
  );
  return (point: IAutoMovieGroundQueryPoint): number | null =>
    readers
      .find(
        ({
          contains,
        }: {
          contains: (point: IAutoMovieGroundQueryPoint) => boolean;
        }): boolean => contains(point),
      )
      ?.height(point) ?? null;
}
