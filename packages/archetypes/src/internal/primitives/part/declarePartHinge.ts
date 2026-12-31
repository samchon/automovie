import type { IAutoMoviePartAxis, IAutoMoviePartRef } from "@automovie/interface";

/** Join two ports by a hinge about the supporting `+Y` port axis. */
export function declarePartHinge(
  from: IAutoMoviePartRef,
  to: IAutoMoviePartRef,
  range: IAutoMoviePartAxis["range"],
  options?: Pick<IAutoMoviePartAxis, "home" | "drive" | "stops" | "when">,
): IAutoMoviePartAxis {
  return options !== undefined
    ? { ...options, type: "hinge", from, to, range }
    : { type: "hinge", from, to, range };
}
