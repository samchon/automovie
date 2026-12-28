import type { IImprintSpot } from "./IImprintSpot";

/**
 * How far above its stated pose a body comes to rest, metres; negative where it
 * sinks. Each touched column answers with its depth below `free` over the
 * compliance, so the body rests where the depths add up to `carried`, the load
 * times the compliance over the area of a column.
 *
 * The sum of the depths rises as the body goes down, by one more column at a time,
 * and is linear between two of them. The columns are therefore taken in the order
 * in which they are touched, and the answer is solved in its own span.
 */
export function liftOfLoad(
  spots: readonly IImprintSpot[],
  carried: number,
): number {
  const order: { touch: number; depth: number }[] = spots
    .map(({ column, lower, touch }: IImprintSpot) => ({
      touch: touch ?? column.height - lower,
      depth: column.free - lower,
    }))
    .sort((a, b): number => b.touch - a.touch);
  let sum: number = 0;
  for (const [count, { touch, depth }] of order.entries()) {
    if (count > 0) {
      const lift: number = (sum - carried) / count;
      if (lift >= touch) return lift;
    }
    sum += depth;
    // An older print can carry the whole load as soon as it is touched.
    if (sum - (count + 1) * touch >= carried) return touch;
  }
  return (sum - carried) / order.length;
}
