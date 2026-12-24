import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceCrossing } from "./ISurfaceCrossing";

/** The place at which a line meets a surface. */
export interface ISurfaceMeeting extends ISurfaceCrossing {
  /** The place, metres. */
  readonly point: IAutoMovieVector3;

  /**
   * How the unit normal turns with the place: three rows of three numbers that take metres along
   * the surface to the change of the normal. All are 0 where the surface is flat. On an edge they
   * are those of one side of it.
   */
  readonly bend: Float64Array;
}
