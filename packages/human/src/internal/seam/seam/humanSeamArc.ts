import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { humanSeamDot } from "./humanSeamDot";
import { humanSeamScale } from "./humanSeamScale";

/**
 * Unit tangent and curvature vector of a curve from its first and second
 * derivatives in any parameter: `T = d1 / |d1|` and
 * `kappa N = (d2 - (d2 . T) T) / |d1|^2`.
 *
 * A zero first derivative is read as speed 1, so a degenerate end yields a
 * zero tangent rather than NaN. The operation order is the one the
 * appendage strip has always used, so its rows are unchanged bit for bit.
 *
 * @param d1 First derivative.
 * @param d2 Second derivative, in the same parameter.
 * @returns `[T, kappa N]`.
 */
export function humanSeamArc(
  d1: readonly number[],
  d2: readonly number[],
): IAutoMovieHumanSeamConstruction.ArcResult {
  const speed: number = Math.hypot(...d1) || 1;
  const T: number[] = humanSeamScale(d1, 1 / speed);
  const along: number = humanSeamDot(d2, T) / speed;
  return [
    T,
    humanSeamScale(
      d2.map((v: number, k: number): number => v + T[k]! * (-along * speed)),
      1 / (speed * speed),
    ),
  ];
}
