import type { IClipNeighbour } from "./IClipNeighbour";
import { weighClipNeighbours } from "./weighClipNeighbours";

/**
 * The rate of each number of a row, from the rows of its neighbours.
 *
 * Uses exact three-point Lagrange weights so smooth joint and carrier trajectories keep
 * consistent first derivatives across stance boundaries without clamping foot-cancellation rates.
 */
export function measureClipRate(
  row: (index: number) => Float64Array,
  width: number,
  neighbours: readonly IClipNeighbour[],
  prepared?: readonly number[],
  indices?: readonly number[],
): Float64Array {
  const rate: Float64Array = new Float64Array(width);
  if (!width) return rate;
  const weights = prepared ?? weighClipNeighbours(neighbours);
  let previous: number | undefined;
  let origin: Float64Array;
  neighbours.forEach(({ index, from }, order) => {
    const there: Float64Array = row(index);
    if (from !== previous) {
      previous = from;
      origin = row(from);
    }
    const weight: number = weights[order]!;
    for (let c: number = 0; c < width; ++c) {
      const i = indices?.[c] ?? c;
      rate[c] = rate[c]! + weight * (there[i]! - origin[i]!);
    }
  });
  return rate;
}
