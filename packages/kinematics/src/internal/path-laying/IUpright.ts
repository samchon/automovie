import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The outward direction of a surface at a place of a way on it.
 *
 * @param at The parameter of the way.
 * @param place The place there.
 * @param speed The change of the place over the parameter.
 * @returns The unit direction and its change over the parameter.
 */
export type IUpright = (
  at: number,
  place: IAutoMovieVector3,
  speed: IAutoMovieVector3,
) => { readonly direction: IAutoMovieVector3; readonly change: IAutoMovieVector3 };
