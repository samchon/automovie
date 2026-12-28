/**
 * Follow both ranks of the closed parameter range over successive monotone
 * pieces. Try the neighbouring rank before bisecting on a jump or reversal.
 * Preserve the original endpoint subtraction to include rounding ties.
 */
export function readCorners(
  params: readonly number[],
  tolerance: number,
): (first: number, last: number) => { readonly begin: number; readonly end: number } {
  let low: number = -Infinity;
  let high: number = -Infinity;
  let begin: number = 0;
  let end: number = 0;
  function rank(value: number, previous: number, index: number, upper: boolean): number {
    if (value === previous) return index;
    const before = (i: number): boolean => upper
      ? params[i]! - value <= tolerance
      : value - params[i]! > tolerance;
    let left: number = 0;
    let right: number = params.length;
    if (value > previous) {
      if (index === right || !before(index)) return index;
      if (++index === right || !before(index)) return index;
      left = index + 1;
    } else {
      if (index === 0 || before(index - 1)) return index;
      if (--index === 0 || before(index - 1)) return index;
      right = index - 1;
    }
    while (left < right) {
      const middle: number = left + Math.floor((right - left) / 2);
      if (before(middle)) left = middle + 1;
      else right = middle;
    }
    return left;
  }
  return (first, last) => {
    const nextLow: number = Math.min(first, last);
    const nextHigh: number = Math.max(first, last);
    begin = rank(nextLow, low, begin, false);
    end = rank(nextHigh, high, end, true);
    low = nextLow;
    high = nextHigh;
    return { begin, end };
  };
}
