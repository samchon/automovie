/** Bracket the monotone length equation. The Taylor lower bound on sinh
 * gives sqrt(6(r−1)); the exponential lower bound gives 2 log(2r)+1.
 */
export function shape(logRatio: number): number {
  let low: number = 0;
  let high: number = Math.min(
    Math.sqrt(6 * Math.expm1(logRatio)),
    2 * (logRatio + Math.LN2) + 1,
  );
  for (;;) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) return middle;
    const square: number = middle * middle;
    const value: number =
      middle < 0.01
        ? Math.log1p(
            square *
              (1 / 6 +
                square * (1 / 120 + square * (1 / 5040 + square / 362880))),
          )
        : middle +
          Math.log(-Math.expm1(-2 * middle)) -
          Math.LN2 -
          Math.log(middle);
    if (value === logRatio) return middle;
    if (value < logRatio) low = middle;
    else high = middle;
  }
}
