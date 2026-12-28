import type { IReadingOrder } from "./IReadingOrder";
import { leastDistances } from "./leastDistances";

/** The seconds that one moment surely lies after another one, by the text alone. */
export function orderDistance(
  { reading: { moments, durations }, distances }: IReadingOrder,
  from: number,
  to: number,
): number {
  const known: Float64Array | undefined = distances.get(from);
  // An edge that nobody named before makes a moment, and then the ways have to be found again.
  const found: Float64Array = known?.length === moments.length
    ? known
    : leastDistances(moments, durations, from);
  distances.set(from, found);
  return found[to]!;
}
