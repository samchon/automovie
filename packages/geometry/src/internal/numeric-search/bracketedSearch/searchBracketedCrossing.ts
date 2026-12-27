import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { foldRootSearch } from "./foldRootSearch";

/**
 * Close a bracket onto where a continuous reading crosses its threshold.
 *
 * `low` stays not past the threshold and `high` past it, as in bisection, until
 * the bracket is no wider than `tolerance`. Illinois false position
 * (`bracketedRoot`) narrows it first, and bisection removes the width that
 * remains. A smooth reading thus takes fewer reads than bisection to the same
 * width. `known` supplies end readings the caller already has.
 */
export function searchBracketedCrossing<ErrorT extends IAutoMovieErrorBase>(
  props: AutoMovieGeometryMath.ICheckedCrossingProps<ErrorT>,
): IAutoMovieResult<AutoMovieGeometryMath.IBracketedCrossingResult, ErrorT, null> {
  type Reading = IAutoMovieResult<number, ErrorT, null>;
  type Bracket = AutoMovieGeometryMath.IBracketedCrossingResult;
  type Search = IAutoMovieResult<Bracket, ErrorT, null>;
  const warnings: ErrorT[] = [];
  function read(x: number): Reading {
    const reading: Reading = props.f(x);
    warnings.push(...(reading.warnings ?? []));
    return reading.success || !warnings.length
      ? reading
      : { ...reading, warnings };
  }
  const initial: Reading = props.known === undefined
    ? read(props.low)
    : { success: true, value: props.known.low };
  if (!initial.success) return initial;
  const terminal: Reading = props.known === undefined
    ? read(props.high)
    : { success: true, value: props.known.high };
  if (!terminal.success) return terminal;
  const first: number = initial.value;
  const last: number = terminal.value;
  // The bracket after a reading `value` at `x` inside it.
  function narrowed(
    bracket: AutoMovieGeometryMath.IBracketedCrossingResult,
    x: number,
    value: number,
  ): AutoMovieGeometryMath.IBracketedCrossingResult {
    if (x <= bracket.low || x >= bracket.high) return bracket;
    return props.past(value)
      ? { low: bracket.low, high: x }
      : { low: x, high: bracket.high };
  }
  const whole: AutoMovieGeometryMath.IBracketedCrossingResult = {
    low: props.low,
    high: props.high,
  };
  let zero: number = NaN;
  const search: Search =
    first !== 0 &&
    last !== 0 &&
    first > 0 !== last > 0 &&
    props.tolerance > 0
      ? foldRootSearch<Search>(
          (
            x: number,
            current: Search,
          ): readonly [number | null, Search] => {
            if (!current.success) return [null, current];
            if (x === props.low) return [first, current];
            if (x === props.high) return [last, current];
            const sampled: Reading = read(x);
            if (!sampled.success) return [null, sampled];
            if (sampled.value === 0) zero = x;
            return [sampled.value, { success: true, value: narrowed(current.value, x, sampled.value) }];
          },
          { success: true, value: whole },
          props.low,
          props.high,
          props.tolerance,
          64,
        ).carried
      : { success: true, value: whole };
  if (!search.success) return search;
  let { low, high }: Bracket = search.value;
  // A reading of exactly zero ends the search with one end on the root and the other one wherever it stood: the threshold
  // then lies beside that end.
  const step: number = Math.max(
    props.tolerance,
    Number.EPSILON * Math.max(Math.abs(low), Math.abs(high)),
  );
  let beside: number = zero === low
    ? low + step
    : zero === high
      ? high - step
      : NaN;
  while (high - low > props.tolerance) {
    const mid: number = beside > low && beside < high
      ? beside
      : (low + high) / 2;
    beside = NaN;
    if (mid <= low || mid >= high) break;
    const sampled: Reading = read(mid);
    if (!sampled.success) return sampled;
    if (props.past(sampled.value)) high = mid;
    else low = mid;
  }
  return {
    success: true,
    value: { low, high },
    ...(warnings.length ? { warnings } : {}),
  };
}
