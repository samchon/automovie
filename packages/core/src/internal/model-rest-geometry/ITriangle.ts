import type { IAutoMovieVector3 } from "@automovie/interface";

/* One placed triangle with its outward unit normal and plane offset. */
export interface ITriangle {
  /**
   * Outward unit normal in world.
   */
  normal: IAutoMovieVector3;

  /**
   * The plane's signed distance from the world origin along the normal.
   */
  offset: number;

  /**
   * The triangle's three vertices in world metres.
   */
  vertices: IAutoMovieVector3[];
}
