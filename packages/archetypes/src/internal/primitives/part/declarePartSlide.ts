import type { IAutoMoviePartAxis, IAutoMoviePartRef } from "@automovie/interface";

/** Join two ports by a slide along the supporting `+Y` port axis. */
export function declarePartSlide(
  from: IAutoMoviePartRef,
  to: IAutoMoviePartRef,
  range: Exclude<IAutoMoviePartAxis["range"], "endless">,
  options?: Pick<IAutoMoviePartAxis, "home" | "drive" | "stops" | "when">,
): IAutoMoviePartAxis {
  return options !== undefined
    ? { ...options, type: "slide", from, to, range }
    : { type: "slide", from, to, range };
}
