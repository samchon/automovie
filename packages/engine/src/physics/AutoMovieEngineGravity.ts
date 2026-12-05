import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The standard gravity every law, solver and default reads.
 *
 * It acts along the canonical frame's -Y.
 */
export namespace AutoMovieEngineGravity {
  /** Standard gravity, 9.80665 m/s² exactly (3rd CGPM, 1901; ISO 80000-3). */
  export const STANDARD: number = 9.80665;

  /** Standard gravity as a world vector, in m/s². */
  export const DOWN: Readonly<IAutoMovieVector3> = {
    x: 0,
    y: -STANDARD,
    z: 0,
  };
}
