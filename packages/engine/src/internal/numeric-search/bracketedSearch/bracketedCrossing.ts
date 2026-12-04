import { foldRootSearch } from "./foldRootSearch";
import type { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Close a bracket onto the place where a continuous reading crosses from one
 * side of a threshold to the other, keeping which end lies on which side: the
 * lower end is never past the threshold and the upper end always is, as a
 * bisection keeps them, at a final width no greater than the one asked.
 *
 * The reading is first driven by the Illinois false position
 * (`bracketedRoot`), each of whose readings is inside the bracket and moves
 * the end of its own side exactly as a bisection's reading does. Whatever
 * width that leaves (a reading of exactly zero ends it at once; a reading
 * that is not finite is never handed to it) is then bisected away, so the
 * final width is the caller's whatever the reading does. A caller that asks
 * the width a number of bisections would leave therefore gets a crossing at
 * least as fine as theirs, in fewer readings where the reading is smooth.
 *
 * @param props The reading less its threshold (`f`, positive on one side);
 *   which sign is past the threshold (`past`); the bracket's two ends, `low`
 *   not past and `high` past; their readings when the caller has them
 *   (`known`), so they are not read again; and the final width, positive.
 * @returns The final bracket: `low`, the greatest argument read that is not
 *   past the threshold, and `high`, the least read that is.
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
