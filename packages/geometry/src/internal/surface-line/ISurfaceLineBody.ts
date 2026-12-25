import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceCrossing } from "./ISurfaceCrossing";
import type { ISurfaceSheet } from "./ISurfaceSheet";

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

  /**
   * What is known of the surface in a tube around a line, or `null` where it may have a gap or a fold
   * there. The function itself is `null` for a convex solid, whose depths at a few lines tell it.
   *
   * @param along Unit direction.
   * @param radius Metres across the line.
   * @param near Metres along the line at which the tube begins.
   * @param far Metres along the line at which it ends.
   */
  readonly sheet: ((
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
    radius: number,
    near: number,
    far: number,
  ) => ISurfaceSheet | null) | null;
}
