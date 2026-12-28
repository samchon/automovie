import type { IReadingOrder } from "./IReadingOrder";
import { leastDistances } from "./leastDistances";

/** The seconds that one moment surely lies after another one, by the text alone. */
export function orderDistance(
  order: IReadingOrder,
  from: number,
  to: number,
): number {
  const { reading: { moments, durations }, distances } = order;
  const known: Float64Array | undefined = distances.get(from);
  // An edge that nobody named before makes a moment, and then the ways have to be found again.
  if (known?.length === moments.length) return known[to]!;
  let prepared = order.prepared;
  if (
    prepared === undefined ||
    prepared.momentCount !== moments.length ||
    prepared.durationCount !== durations.length
  ) {
    prepared = {
      momentCount: moments.length,
      durationCount: durations.length,
      run: leastDistances.prepare(moments, durations),
    };
    order.prepared = prepared;
  }
  const found: Float64Array = prepared.run(from);
  distances.set(from, found);
  return found[to]!;
}
