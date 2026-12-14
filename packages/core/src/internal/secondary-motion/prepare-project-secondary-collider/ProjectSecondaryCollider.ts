import type { IAutoMovieVector3 } from "@automovie/interface";

/** Move a tip on its segment's length sphere using this collider. */
export type ProjectSecondaryCollider = (
  radius: number,
  base: IAutoMovieVector3,
  length: number,
  tip: IAutoMovieVector3,
) => IAutoMovieVector3;
