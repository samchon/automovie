import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place at which a whole line passes through a surface. */
export interface ISurfaceCrossing {
  /** Metres along the line from its start, below 0 behind it. */
  readonly distance: number;

  /** The outward unit normal there. */
  readonly normal: IAutoMovieVector3;
}
