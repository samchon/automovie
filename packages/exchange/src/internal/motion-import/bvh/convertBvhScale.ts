import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBvhScale } from "./IBvhScale";

/**
 * Expresses a scale along the file's axes along the world axes.
 *
 * With `b_k` the world direction of the file's axis `k`, the scale is the matrix
 * `sum s_k b_k b_k^T`. It is a scale along the world axes only if its other elements
 * vanish, up to 2^-20 of the largest factor for the rounding of the basis. Otherwise
 * the factors along the world axes are kept and the shear between them is lost.
 *
 * @param axes World directions of the file's X, Y and Z axes.
 */
export function convertBvhScale(
  { x, y, z }: IAutoMovieVector3,
  axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
): IBvhScale {
  function element(row: "x" | "y" | "z", column: "x" | "y" | "z"): number {
    return (
      x * axes[0][row] * axes[0][column] +
      y * axes[1][row] * axes[1][column] +
      z * axes[2][row] * axes[2][column]
    );
  }
  const rest: number = Math.max(
    Math.abs(element("x", "y")),
    Math.abs(element("y", "z")),
    Math.abs(element("z", "x")),
  );
  return {
    scale: { x: element("x", "x"), y: element("y", "y"), z: element("z", "z") },
    exact: rest <= (1 / (1 << 20)) * Math.max(Math.abs(x), Math.abs(y), Math.abs(z)),
  };
}
