import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { humanMouthContactAt } from "../head/mouth/humanMouthContactAt";

/**
 * Read the height of the cut between the lips, in millimetres at lateral
 * position z in millimetres. The cut follows the realized host surface.
 * Its departure from the construction curve can exceed the spacing of
 * successive rows on the outer lip. Classifying those rows against the
 * construction curve then stretches intact skin across the opening.
 *
 * Intersect both polygonal rims with the sagittal plane at z and bisect
 * their gap. A rim ends at its last sample toward each commissure. A
 * surface without a cut keeps the construction line for face binding.
 */
export function prepareHumanLipContact(
  positions: ArrayLike<number>,
  sides: Int8Array,
  mouth: IAutoMovieHumanOralAnatomy,
): (z: number) => number {
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < sides.length; ++v) {
    if (sides[v] === 1) upper.push(v);
    else if (sides[v] === -1) lower.push(v);
  }
  if (!upper.length || !lower.length)
    return (z: number): number => humanMouthContactAt(mouth, z);
  const lateral = (v: number): number => 1000 * positions[3 * v + 2]!;
  const height = (v: number): number => 1000 * positions[3 * v + 1]!;
  upper.sort((a: number, b: number): number => lateral(a) - lateral(b));
  lower.sort((a: number, b: number): number => lateral(a) - lateral(b));
  // Extract sorted rim coordinates once at prepare time so the returned
  // evaluator never re-reads `positions` or `sides` on subsequent queries.
  const upperZ: Float64Array = new Float64Array(upper.length);
  const upperY: Float64Array = new Float64Array(upper.length);
  for (let i: number = 0; i < upper.length; ++i) {
    const v: number = upper[i]!;
    upperZ[i] = lateral(v);
    upperY[i] = height(v);
  }
  const lowerZ: Float64Array = new Float64Array(lower.length);
  const lowerY: Float64Array = new Float64Array(lower.length);
  for (let i: number = 0; i < lower.length; ++i) {
    const v: number = lower[i]!;
    lowerZ[i] = lateral(v);
    lowerY[i] = height(v);
  }
  function read(zs: Float64Array, ys: Float64Array, z: number): number {
    let lo: number = 0;
    let hi: number = zs.length - 1;
    if (z <= zs[lo]!) return ys[lo]!;
    if (z >= zs[hi]!) return ys[hi]!;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >>> 1;
      if (zs[mid]! <= z) lo = mid;
      else hi = mid;
    }
    const za: number = zs[lo]!;
    const zb: number = zs[hi]!;
    const t: number = (z - za) / (zb - za);
    return (1 - t) * ys[lo]! + t * ys[hi]!;
  }
  return (z: number): number => (read(upperZ, upperY, z) +
    read(lowerZ, lowerY, z)) /
    2;
}
