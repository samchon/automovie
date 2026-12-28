import type { IAutoMoviePartSpace } from "@automovie/interface";

/** Key identifying the blocker solids of one opening within a declared part space. */
export interface IPartOpeningKey {
  readonly space: IAutoMoviePartSpace;
  readonly path: readonly string[];
}
