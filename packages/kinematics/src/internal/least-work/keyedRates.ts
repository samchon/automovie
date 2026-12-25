/**
 * Rates at the keys of one number with the least integral of the squared acceleration,
 * among those with which no piece runs back.
 *
 * Between two keys the curve is a cubic. A rate from 0 to 3 times the smaller of both
 * slopes beside it keeps a cubic from running back, and it is 0 where the number turns. The
 * integral is convex in all rates, and each step finds the least in one of them. A step
 * passes on at most half of a change, so the repeats end at the one answer.
 *
 * @param seconds Seconds of the keys, strictly rising.
 * @param stated The rate at each key, or `null` where it is open. Both ends are stated.
 */
export function keyedRates(
  seconds: readonly number[],
  values: readonly number[],
  stated: readonly (number | null)[],
): number[] {
  const lengths: number[] = seconds.slice(1).map(
    (second: number, index: number): number => second - seconds[index]!,
  );
  const slopes: number[] = lengths.map(
    (length: number, index: number): number => (values[index + 1]! - values[index]!) / length,
  );
  const rates: number[] = stated.map(
    (rate: number | null): number => rate ?? 0,
  );
  const least: number = CLOSENESS *
    Math.max(...slopes.map(Math.abs), ...rates.map(Math.abs));
  for (let change: number = Infinity; change > least; ) {
    change = 0;
    for (let key: number = 1; key < seconds.length - 1; ++key) {
      if (stated[key] !== null) continue;
      const [before, after]: readonly [number, number] = [
        lengths[key - 1]!,
        lengths[key]!,
      ];
      const [into, out]: readonly [number, number] = [
        slopes[key - 1]!,
        slopes[key]!,
      ];
      const free: number =
        ((3 * into -
          rates[key -
          1]!) / before +
          (3 * out -
          rates[key +
          1]!) / after) /
          (2 / before +
          2 / after);
      const greatest: number = into * out > 0
        ? 3 * Math.min(Math.abs(into), Math.abs(out))
        : 0;
      const rate: number = Math.sign(into) *
        Math.min(greatest, Math.max(0, Math.sign(into) * free));
      change = Math.max(change, Math.abs(rate - rates[key]!));
      rates[key] = rate;
    }
  }
  return rates;
}

/** Greatest change of a rate that ends the repeats, as a share of the greatest slope or stated rate. */
const CLOSENESS: number = 1e-9;
