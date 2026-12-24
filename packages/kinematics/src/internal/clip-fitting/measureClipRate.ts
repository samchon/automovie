import type { IClipNeighbour } from "./IClipNeighbour";
import { weighClipNeighbours } from "./weighClipNeighbours";

/** The rate of each number of a row, from the rows of its neighbours. */
export function measureClipRate(
  row: (index: number) => Float64Array,
  width: number,
  neighbours: readonly IClipNeighbour[],
): Float64Array {
  const rate: Float64Array = new Float64Array(width);
  const weights: readonly number[] = weighClipNeighbours(neighbours);
  neighbours.forEach(({ index, from }, order) => {
    const there: Float64Array = row(index);
    const here: Float64Array = row(from);
    for (let c: number = 0; c < width; ++c)
      rate[c] = rate[c]! + weights[order]! * (there[c]! - here[c]!);
  });
  return rate;
}
