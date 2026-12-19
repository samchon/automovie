import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";

/** Write a feature's bounds over its pass start and prediction at `base`. */
export function readIndexedClothFeatureBounds(
  feature: IndexedClothFeature,
  { position, predicted }: IndexedClothMoment,
  bounds: Float64Array<ArrayBufferLike>,
  base: number,
): void {
  const length: number = feature.length;
  if (length === 0) {
    bounds[base] = Infinity;
    bounds[base + 1] = Infinity;
    bounds[base + 2] = Infinity;
    bounds[base + 3] = -Infinity;
    bounds[base + 4] = -Infinity;
    bounds[base + 5] = -Infinity;
    return;
  }
  const first: number = 3 * feature[0]!;
  for (let axis: number = 0; axis < 3; ++axis) {
    const a: number = position[first + axis]!;
    const b: number = predicted[first + axis]!;
    bounds[base + axis] = a < b ? a : b;
    bounds[base + 3 + axis] = a > b ? a : b;
  }
  for (let k: number = 1; k < length; ++k) {
    const at: number = 3 * feature[k]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      const a: number = position[at + axis]!;
      const b: number = predicted[at + axis]!;
      if (a < bounds[base + axis]!) bounds[base + axis] = a;
      if (b < bounds[base + axis]!) bounds[base + axis] = b;
      if (a > bounds[base + 3 + axis]!) bounds[base + 3 + axis] = a;
      if (b > bounds[base + 3 + axis]!) bounds[base + 3 + axis] = b;
    }
  }
}
