import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClipNeighbour } from "./IClipNeighbour";

/**
 * The factor on the difference of each neighbour whose sum is the rate of the parabola
 * through all three samples, or of the line through two.
 */
export function weighClipNeighbours(
  neighbours: readonly IClipNeighbour[],
): readonly number[] {
  if (neighbours.length < 2)
    return neighbours.map(({ seconds }) => 1 / seconds);
  const [{ seconds: h }, { seconds: k }] = neighbours as readonly [IClipNeighbour, IClipNeighbour];
  // The two offsets must describe three distinguishable clocks. When the
  // short interval vanishes in their difference, its secant cannot set
  // the tangent for the long interval. Equal offsets list the nearest first.
  if (h === k || h - k === h) return [1 / h, 0];
  if (k - h === k) return [0, 1 / k];
  // Both offsets affect the difference, so their magnitudes are within
  // 54 binary exponents. In the ordinary range the two products stay
  // normal even when subtraction loses a further 53 bits. Otherwise
  // shift the unit of time exactly. The weights have inverse time units.
  const magnitude = Math.abs(h);
  if (magnitude >= 1e-135 && magnitude <= 1e135)
    return [k / (h * (k - h)), -h / (k * (k - h))];
  // Shifting by 640 puts even the smallest subnormal above 2^-435
  // and the greatest finite offset below 2^385 on their respective paths.
  const scale = AutoMovieGeometryMath.pow(2, magnitude < 1 ? 640 : -640);
  const a = h * scale;
  const b = k * scale;
  const gap = b - a;
  return [b / (a * gap) * scale, -a / (b * gap) * scale];
}
