import { roundOutward } from "./roundOutward";

/** An upper bound of the distance from the origin to the farthest corner of a box. */
export function farthestCorner(box: readonly number[]): number {
  let squared: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const far: number = Math.max(-box[axis]!, box[3 + axis]!);
    squared = roundOutward(squared + roundOutward(far * far, true), true);
  }
  return roundOutward(Math.sqrt(squared), true);
}
