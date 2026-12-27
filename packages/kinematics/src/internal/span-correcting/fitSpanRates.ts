/**
 * Minimise the integral of squared acceleration through fixed joint values,
 * with the rate on the inside of each end held. Seconds are strictly increasing.
 *
 * Equating the two Hermite accelerations at each interior knot gives a
 * diagonally dominant tridiagonal system. Thomas elimination needs just
 * the divided upper diagonal and the answer. An end is never eliminated.
 */
export function fitSpanRates(
  seconds: ArrayLike<number>,
  values: ArrayLike<number>,
  begin: number,
  end: number,
): Float64Array {
  const last = seconds.length - 1;
  const rates = new Float64Array(seconds.length);
  rates[0] = begin;
  rates[last] = end;
  if (last < 2) return rates;
  const upper = new Float64Array(last);
  let left = seconds[1]! - seconds[0]!;
  let before = (values[1]! - values[0]!) / left;
  for (let i = 1; i < last; ++i) {
    const right = seconds[i + 1]! - seconds[i]!;
    const after = (values[i + 1]! - values[i]!) / right;
    const pivot = 2 * (left + right) - right * upper[i - 1]!;
    rates[i] =
      (3 * (right * before +
      left * after) -
      right * rates[i -
      1]!) / pivot;
    upper[i] = left / pivot;
    left = right;
    before = after;
  }
  for (let i = last - 1; i > 0; --i)
    rates[i] = rates[i]! - upper[i]! * rates[i + 1]!;
  return rates;
}
