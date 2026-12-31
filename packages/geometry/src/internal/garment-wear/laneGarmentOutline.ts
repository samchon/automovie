import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";

/** The lane at a way along an outline. */
export function laneGarmentOutline(
  { cumulative }: IGarmentOutline,
  target: number,
): number {
  const total: number = cumulative[GARMENT_LANES]!;
  const way: number = target - total * Math.floor(target / total);
  // The lane is the first that ends beyond the way.
  let lane: number = 0;
  let high: number = GARMENT_LANES - 1;
  while (lane < high) {
    const middle: number = Math.floor((lane + high) / 2);
    if (cumulative[middle + 1]! <= way) lane = middle + 1;
    else high = middle;
  }
  return lane +
    (way -
    cumulative[lane]!) / (cumulative[lane +
    1]! -
    cumulative[lane]!);
}
