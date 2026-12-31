import type { IAutoMovieGarmentSite } from "@automovie/interface";

/** Declare a surface site with its authored outline unchanged. */
export function declareSurface(
  input: Omit<IAutoMovieGarmentSite.ISurface, "type">,
): IAutoMovieGarmentSite.ISurface {
  return { ...input, type: "surface" };
}
