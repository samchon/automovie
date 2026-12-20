import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHandWindow } from "@automovie/interface";

/**
 * The bump `(1 - x^2)^3` of a coordinate scaled so its edge is at 1; zero
 * outside.
 *
 * @param x Coordinate over the window's half extent, so the window is `|x| < 1`.
 */
export function humanHandWindowBump(x: number): IAutoMovieHumanHandWindow.IJet {
  if (Math.abs(x) >= 1) return { value: 0, slope: 0, curvature: 0 };
  const q: number = 1 - x * x;
  return {
    value: AutoMovieGeometryMath.pow(q, 3),
    slope: -6 * x * q * q,
    curvature: q * (30 * x * x - 6),
  };
}
