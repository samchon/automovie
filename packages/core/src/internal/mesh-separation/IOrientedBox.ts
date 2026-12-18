import type { IAutoMovieVector3 } from "@automovie/interface";

/** A box turned in space. */
export interface IOrientedBox {
  /** Its middle, metres. */
  readonly center: IAutoMovieVector3;

  /** Half its size along each of its axes, metres, not negative. */
  readonly half: IAutoMovieVector3;

  /** Its three unit axes, square to each other. */
  readonly axes: readonly [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
}
