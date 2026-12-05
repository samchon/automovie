import { foldRootSearch } from "./foldRootSearch";
import type { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Close a bracket onto where a continuous reading crosses its threshold.
 *
 * `low` stays not past the threshold and `high` past it, as in bisection, until
 * the bracket is no wider than `tolerance`. Illinois false position
 * (`bracketedRoot`) narrows it first, and bisection removes the width that
 * remains. A smooth reading thus takes fewer reads than bisection to the same
 * width. `known` supplies end readings the caller already has.
 */
export function bracketedCrossing(
  props: AutoMovieEngineMath.IBracketedCrossingProps,
): AutoMovieEngineMath.IBracketedCrossingResult {
  const first: number = props.known?.low ?? props.f(props.low);
  const last: number = props.known?.high ?? props.f(props.high);
  // The bracket after a reading `value` at `x` inside it.
  function narrowed(
    bracket: AutoMovieEngineMath.IBracketedCrossingResult,
    x: number,
    value: number,
  ): AutoMovieEngineMath.IBracketedCrossingResult {
    if (!(x > bracket.low && x < bracket.high)) return bracket;
    return props.past(value)
      ? { low: bracket.low, high: x }
      : { low: x, high: bracket.high };
  }
  const whole: AutoMovieEngineMath.IBracketedCrossingResult = {
    low: props.low,
    high: props.high,
  };
  let { low, high }: AutoMovieEngineMath.IBracketedCrossingResult =
    first !== 0 &&
    last !== 0 &&
    first > 0 !== last > 0 &&
    props.tolerance > 0
      ? foldRootSearch<AutoMovieEngineMath.IBracketedCrossingResult>(
          (
            x: number,
            bracket: AutoMovieEngineMath.IBracketedCrossingResult,
          ): readonly [number, AutoMovieEngineMath.IBracketedCrossingResult] => {
            if (x === props.low) return [first, bracket];
            if (x === props.high) return [last, bracket];
            const value: number = props.f(x);
            return [value, narrowed(bracket, x, value)];
          },
          whole,
          props.low,
          props.high,
          props.tolerance,
          64,
        ).carried
      : whole;
  while (high - low > props.tolerance) {
    const mid: number = (low + high) / 2;
    if (mid <= low || mid >= high) break;
    if (props.past(props.f(mid))) high = mid;
    else low = mid;
  }
  return { low, high };
}
