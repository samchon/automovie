import type { IAutoMovieBuiltSpace } from "@automovie/interface";

/** Classify one half-space cell without a shell as convex. */
export function builtSpaceIsConvex(space: IAutoMovieBuiltSpace): boolean {
  return space.shell === undefined && space.cells.length === 1;
}
