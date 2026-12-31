import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { midpoint } from "../../scalar-arithmetic/scalarArithmetic/midpoint";
import { foldRootSearch } from "./foldRootSearch";

/**
 * Close a bracket onto where a continuous reading crosses its threshold.
 *
 * `low` stays not past the threshold and `high` past it, as in bisection, until
 * the bracket is no wider than `tolerance`. Where a reading is exactly zero at an
 * end, the threshold can lie beside that end, so the place one step away is read
 * first. Illinois false position (`bracketedRoot`) narrows a bracket whose ends
 * differ in sign, and bisection removes the width that remains. A smooth reading
 * thus takes fewer reads than bisection to the same width. `known` supplies end
 * readings the caller already has.
 */
export function searchBracketedCrossing<ErrorT extends IAutoMovieErrorBase>(
  props: AutoMovieGeometryMath.ICheckedCrossingProps<ErrorT>,
): IAutoMovieResult<AutoMovieGeometryMath.IBracketedCrossingResult, ErrorT, null> {
  type Reading = IAutoMovieResult<number, ErrorT, null>;
  type Search = IAutoMovieResult<IBracket, ErrorT, null>;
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

  /** The bracket after a reading `value` at `x` inside it. */
  function narrowed(bracket: IBracket, x: number, value: number): IBracket {
    if (x <= bracket.low || x >= bracket.high) return bracket;
    return props.past(value)
      ? { ...bracket, high: x, above: value }
      : { ...bracket, low: x, below: value };
  }
  /** Narrow a bracket whose ends differ in sign by false position. */
  function interpolated(start: IBracket): Search {
    return foldRootSearch<Search>(
      (x: number, current: Search): readonly [number | null, Search] => {
        if (!current.success) return [null, current];
        if (x === start.low) return [start.below, current];
        if (x === start.high) return [start.above, current];
        const sampled: Reading = read(x);
        return sampled.success
          ? [sampled.value, { success: true, value: narrowed(current.value, x, sampled.value) }]
          : [null, sampled];
      },
      { success: true, value: start },
      start.low,
      start.high,
      props.tolerance,
      64,
    ).carried;
  }

  let bracket: IBracket = {
    low: props.low,
    high: props.high,
    below: initial.value,
    above: terminal.value,
  };
  let interpolates: boolean = props.tolerance > 0;
  // A reading that stays zero beside a zero tells nothing of the way out, so it is halved.
  let flat: boolean = false;
  let probed: number = NaN;
  while (bracket.high - bracket.low > props.tolerance) {
    const { low, high, below, above }: IBracket = bracket;
    // A reading taken beside a zero is too small for a chord to leave it.
    if (
      interpolates && low !== probed && high !== probed &&
      below !== 0 && above !== 0 && below > 0 !== above > 0
    ) {
      interpolates = false;
      const search: Search = interpolated(bracket);
      if (!search.success) return search;
      bracket = search.value;
      continue;
    }
    const step: number = Math.max(
      props.tolerance,
      Number.EPSILON * Math.max(Math.abs(low), Math.abs(high)),
    );
    const beside: number = below === 0 ? low + step : high - step;
    const probes: boolean = !flat && (below === 0 || above === 0) &&
      beside > low && beside < high;
    const x: number = probes ? beside : midpoint(low, high);
    if (x <= low || x >= high) break;
    const sampled: Reading = read(x);
    if (!sampled.success) return sampled;
    if (probes) {
      probed = x;
      flat = sampled.value === 0;
    }
    bracket = narrowed(bracket, x, sampled.value);
  }
  return {
    success: true,
    value: { low: bracket.low, high: bracket.high },
    ...(warnings.length ? { warnings } : {}),
  };
}

/** A bracket with the readings at its ends. */
interface IBracket extends AutoMovieGeometryMath.IBracketedCrossingResult {
  readonly below: number;
  readonly above: number;
}
