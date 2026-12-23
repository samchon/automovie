import type { IAutoMovieVector2 } from "@automovie/interface";

/** A rectangle to fill, the points it already holds and the stream to draw from. */
export interface IGrowPoissonDiskProps {
  /** Least corner of the rectangle. */
  min: IAutoMovieVector2;

  /** Greatest corner. A side without length holds points along the other. */
  max: IAutoMovieVector2;

  /** Least distance between two points, above zero. */
  distance: number;

  /** Points to start from, inside the rectangle and the distance apart; added to. */
  points: IAutoMovieVector2[];

  /** The next number of the stream, in `[0, 1)`. */
  draw(): number;

  /** Points to stop at; the rectangle is filled when absent. */
  count?: number | undefined;
}
