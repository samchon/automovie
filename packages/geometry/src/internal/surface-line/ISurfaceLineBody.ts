import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceCrossing } from "./ISurfaceCrossing";

/** A solid in the form in which lines are met with it, in the axes that place it. */
export interface ISurfaceLineBody {
  /**
   * Every place at which a line passes through the surface, by rising distance.
   *
   * @param along Unit direction.
   * @param start Least distance that counts, metres, 0 or below.
   */
  readonly crossings: (
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
    start: number,
  ) => readonly ISurfaceCrossing[];

  /**
   * The first of these places at or beyond the start of the line, without a search for the others.
   *
   * @param along Unit direction.
   */
  readonly first: (
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
  ) => ISurfaceCrossing | null;

  /** Ordered crossings through the first possible meeting, including the sunk interval. */
  readonly approach?: (
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
    sunk: number,
  ) => readonly ISurfaceCrossing[];

  /** How the normal turns with the place, as in a meeting. */
  readonly bend: (
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ) => Float64Array;
}
