import type { IAutoMovieProfilePoint } from "@automovie/interface";

/** The way of a taut line round an outline. */
export interface IModelStrapRoute {
  /** Its corners, from the first end to the last. */
  readonly points: readonly IAutoMovieProfilePoint[];

  /** The number of the corner where it last touches, or `null` if none. */
  readonly last: number | null;
}
