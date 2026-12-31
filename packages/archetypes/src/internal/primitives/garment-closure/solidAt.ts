import type { IAutoMovieGarmentSolid } from "@automovie/interface";

/** Bind a solid to the named site in the same coordinate frame. */
export function solidAt(
  site: string,
  body: IAutoMovieGarmentSolid.IBody,
): IAutoMovieGarmentSolid {
  return { ...body, id: site, site };
}
