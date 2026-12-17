import {
  AutoMovieCoreGravity,
  AutoMovieCoreKeyframeSearch,
} from "@automovie/core";

/**
 * Bound the supported body's downward acceleration at phase keys.
 *
 * The slopes of y + g t² / 2 must be nondecreasing. Pool neighboring
 * slopes in duration-weighted blocks (Barlow et al., Statistical Inference
 * Under Order Restrictions, 1972, PAVA). As in SciPy e29dcb6,
 * scipy/optimize/_pava/pava_pybind.cpp, equal slopes share a block.
 * A block's weighted sum telescopes to its endpoint difference. Compare
 * velocities at the shared time to avoid squaring absolute film times.
 *
 * Supply distinct sorted seconds and the height limit at each second.
 */
export function prepareLeggedCeiling(
  times: readonly number[],
  height: (time: number) => number,
  downward: number = AutoMovieCoreGravity.STANDARD,
): (time: number) => number {
  const gravity: number = downward / 2;
  const knots: number[] = [];
  const limits: number[] = [];
  const rates: number[] = [];
  for (const t of times) {
    const y: number = height(t);
    while (knots.length > 0) {
      const i: number = knots.length - 1;
      const span: number = t - knots[i]!;
      const rate: number = (y - limits[i]!) / span + gravity * span;
      if (
        i === 0 ||
        rates[i -
        1]! - 2 * gravity * (knots[i]! -
        knots[i -
        1]!) < rate
      ) {
        rates.push(rate);
        break;
      }
      knots.pop();
      limits.pop();
      rates.pop();
    }
    knots.push(t);
    limits.push(y);
  }
  const after: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    knots.length,
    (i: number): number => knots[i]!,
  );
  return (t: number): number => {
    const i: number = after(t) - 1;
    if (i < 0) return limits[0]!;
    if (i === rates.length) return limits[i]!;
    const elapsed: number = t - knots[i]!;
    return limits[i]! + elapsed * (rates[i]! - gravity * elapsed);
  };
}
