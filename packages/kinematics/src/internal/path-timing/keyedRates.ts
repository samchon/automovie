import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import { GREATEST_RATE } from "./GREATEST_RATE";
import type { IKeyedKnot } from "./IKeyedKnot";

/**
 * The rates at the places of a keyed way with the least squared acceleration, among those
 * for which no piece runs back.
 *
 * Each free rate is set in turn to the best one between its neighbours, held between 0
 * and three times the lower slope beside it. A round at least halves what is missing,
 * because half of both neighbours counts for each. It ends when no rate changes by more than the
 * closeness of a duration. Both pieces beside a place have one rate, so what is left makes no jump.
 */
export function keyedRates(knots: readonly IKeyedKnot[]): readonly number[] {
  const last: number = knots.length - 1;
  const seconds: readonly number[] = knots.slice(1).map(
    ({ second }: IKeyedKnot, piece: number): number => second - knots[piece].second,
  );
  const slopes: readonly number[] = knots.slice(1).map(
    ({ at }: IKeyedKnot, piece: number): number => (at - knots[piece].at) / seconds[piece],
  );
  const rates: number[] = knots.map(
    ({ rate }: IKeyedKnot): number => rate ?? 0,
  );
  const closeness: number = DURATION_CLOSENESS * Math.max(...slopes);
  for (let change: number = Infinity; change > closeness; ) {
    change = 0;
    for (let at: number = 1; at < last; ++at) {
      if (knots[at].rate !== null) continue;
      const [before, after]: readonly [number, number] = [
        seconds[at - 1],
        seconds[at],
      ];
      const best: number =
        ((3 * slopes[at -
          1] -
          rates[at -
          1]) / before +
          (3 * slopes[at] -
          rates[at +
          1]) / after) /
          (2 / before +
          2 / after);
      const rate: number = Math.min(
        GREATEST_RATE * Math.min(slopes[at - 1], slopes[at]),
        Math.max(0, best),
      );
      change = Math.max(change, Math.abs(rate - rates[at]));
      rates[at] = rate;
    }
  }
  return rates;
}
