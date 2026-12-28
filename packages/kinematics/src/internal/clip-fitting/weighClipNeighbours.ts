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
  return [k / (h * (k - h)), -h / (k * (k - h))];
}
