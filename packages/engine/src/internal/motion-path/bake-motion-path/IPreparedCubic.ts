import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The readers of one cubic by its `u`.
 */
export interface IPreparedCubic {
  point: (u: number) => IAutoMovieVector3;
  first: (u: number) => IAutoMovieVector3;
  second: (u: number) => IAutoMovieVector3;
  tangent: (u: number) => IAutoMovieVector3;
  speed: (u: number) => number;

  /** The arc length between two places, by the eight-point rule. */
  length: (a: number, b: number) => number;

  /** Whether the cubic is straight and evenly run. */
  straight: boolean;
}
