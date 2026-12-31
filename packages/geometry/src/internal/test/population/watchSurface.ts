import type { IAutoMovieWorldSurface } from "@automovie/interface";

/**
 * Copy a surface that tells each read of its outline.
 *
 * Building a ground index reads the outline and probing it does not, so the reads count the
 * builds. How many reads one build makes is for the caller to measure on a build of its own.
 */
export function watchSurface(
  surface: IAutoMovieWorldSurface,
  read: () => void,
): IAutoMovieWorldSurface {
  const { polygon } = surface;
  return {
    ...surface,
    get polygon(): IAutoMovieWorldSurface["polygon"] {
      read();
      return polygon;
    },
  };
}
