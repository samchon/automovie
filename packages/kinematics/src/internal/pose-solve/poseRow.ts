import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";

/** Bring one compared number to tolerances and to radians and metres. */
export function poseRow(
  freedoms: readonly IPoseProblem.IFreedom[],
  { part, pair, value, unit, asked, tolerance, change, along, drifts, active, key }: IComparedRow,
  { statement, ask, weight = 1, limit, spared = 0 }: IRowSource,
): IPoseRow {
  const least: number = asked.least + spared;
  const most: number = asked.most + spared;
  const count: number = freedoms.length;
  const scaled = (of: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(count);
    if (active !== undefined && of === change) {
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
    lower: (least - value) / tolerance,
    upper: (most - value) / tolerance,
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
