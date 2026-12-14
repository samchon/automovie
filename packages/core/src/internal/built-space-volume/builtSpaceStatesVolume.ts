import type { IAutoMovieBuiltSpace } from "@automovie/interface";

/** Detect a declared cell or shell, including an unbounded cell. */
export function builtSpaceStatesVolume(space: IAutoMovieBuiltSpace): boolean {
  return space.cells.length !== 0 || space.shell !== undefined;
}
