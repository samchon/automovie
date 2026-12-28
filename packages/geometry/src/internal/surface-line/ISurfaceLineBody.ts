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

  /** How the normal turns with the place, as in a meeting. */
  readonly bend: (
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ) => Float64Array;
}
