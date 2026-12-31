import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";

/** Key identifying the blocker solids of one opening within a compiled part space. */
export interface IPartOpeningKey {
  readonly compiled: IAutoMovieGeometryPartSpaceCompiled;
  readonly path: readonly string[];
}
