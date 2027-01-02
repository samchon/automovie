import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import { boundDifference } from "../motion-measuring/boundDifference";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";

/** Bring one compared number to tolerances and to radians and metres. */
export function poseRow(
  freedoms: readonly IPoseProblem.IFreedom[],
  { part, pair, value, reading, unit, asked, tolerance, change, along, drifts, active, key }: IComparedRow,
  { statement, ask, weight = 1, limit, spared = 0 }: IRowSource,
): IPoseRow {
  const least: number = asked.least + spared;
  const most: number = asked.most + spared;
  // Keep the reported value rounded, but require the whole interval to fit.
  // Subtract the bound before restoring a correction smaller than one ulp.
  const difference = (limit: number, upper: boolean): number => {
    if (!reading || limit === Infinity || limit === -Infinity)
      return limit - value;
    const key = upper ? "far" : "near";
    const residual = reading.near === reading.far ? undefined : reading.residual;
    return residual
      ? 0 - boundDifference(value, limit, residual[key], upper)
      : 0 - boundDifference(reading[key], limit, 0, upper);
  };
  const lower = difference(least, false) / tolerance;
  const upper = difference(most, true) / tolerance;
  // An interval wider than the request has no shift that fits it.
  // Aim the step at the minimax shift, retaining the larger endpoint
  // miss for ranking, termination and the public answer.
  const crossed = reading !== undefined && lower > upper;
  const aim = !crossed ? 0
    : lower < Infinity && upper > -Infinity
      ? lower / 2 + upper / 2
      : (least / 2 + most / 2 - value) / tolerance;
  const count: number = freedoms.length;
  const scaled = (of: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(count);
    if (active !== undefined && of === change &&
      (pair < 0 || change.length === count + 1)) {
      for (const unknown of active)
        if (unknown < count)
          out[unknown] = (of[unknown]! *
          freedoms[unknown]!.scale) / tolerance;
      return out;
    }
    for (let unknown: number = 0; unknown < count; ++unknown)
      out[unknown] = (of[unknown]! * freedoms[unknown]!.scale) / tolerance;
    return out;
  };
  return {
    statement,
    pair,
    part,
    limit: limit ?? null,
    ...(ask && { ask }),
    ...(key === undefined ? {} : { key }),
    value,
    unit,
    tolerance,
    weight,
    lower: crossed ? aim : lower,
    upper: crossed ? aim : upper,
    ...(crossed && { enclosedError: lower >= -upper ? -lower : -upper }),
    change: scaled(change),
    along: along === undefined
      ? null
      : (step: Float64Array): Float64Array | null => {
          const unscaled: Float64Array = new Float64Array(count);
          for (let unknown: number = 0; unknown < count; ++unknown)
            unscaled[unknown] = step[unknown]! * freedoms[unknown]!.scale;
          const other: Float64Array = along(unscaled);
          let same: boolean = true;
          for (let unknown: number = 0; unknown < count; ++unknown) {
            if (other[unknown] !== change[unknown]) {
              same = false;
              break;
            }
          }
          return same ? null : scaled(other);
        },
    rate: (value - least <= most - value ? asked.leastRate : asked.mostRate) / tolerance,
    drift: drifts ? change[count]! / tolerance : null,
  };
}

/** What a compared number does not say of itself. */
interface IRowSource {
  /** Number of the statement, or -1. */
  readonly statement: number;

  /** What is asked for with it, where it is a part of an ask. */
  readonly ask?: StatementAsk;

  /** Its weight. Absent, 1. */
  readonly weight?: number;

  /** What asks for the row where no statement does. */
  readonly limit?: IAutoMovieStagingOpponentLimit;

  /** Part of its present error that is not asked yet, where a far target is followed in parts. */
  readonly spared?: number;
}
