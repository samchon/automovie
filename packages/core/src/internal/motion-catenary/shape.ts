import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";

/** Bracket the monotone length equation. The Taylor lower bound on sinh
 * gives sqrt(6(r−1)); the exponential lower bound gives 2 log(2r)+1.
 */
export function shape(logRatio: number): number {
  return bracketedBisection(
    (x: number): boolean => {
      const square: number = x * x;
      const value: number =
        x < 0.01
          ? Math.log1p(
              square *
                (1 / 6 +
                  square * (1 / 120 + square * (1 / 5040 + square / 362880))),
            )
          : x + Math.log(-Math.expm1(-2 * x)) - Math.LN2 - Math.log(x);
      return value < logRatio;
    },
    0,
    Math.min(
      Math.sqrt(6 * Math.expm1(logRatio)),
      2 * (logRatio + Math.LN2) + 1,
    ),
    Number.MIN_VALUE,
  );
}
