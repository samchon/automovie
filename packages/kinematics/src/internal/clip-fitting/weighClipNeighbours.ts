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
  return [k / (h * (k - h)), -h / (k * (k - h))];
}
