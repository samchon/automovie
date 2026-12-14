import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";

/** Write a feature's bounds over its pass start and prediction at `base`. */
export function readIndexedClothFeatureBounds(
  feature: IndexedClothFeature,
  { position, predicted }: IndexedClothMoment,
  bounds: Float64Array<ArrayBufferLike>,
  base: number,
): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const particle of feature) {
      const at: number = 3 * particle + axis;
      low = Math.min(low, position[at]!, predicted[at]!);
      high = Math.max(high, position[at]!, predicted[at]!);
    }
    bounds[base + axis] = low;
    bounds[base + 3 + axis] = high;
  }
}
