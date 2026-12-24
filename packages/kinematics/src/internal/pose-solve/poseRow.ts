import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";

/** Bring one compared number to tolerances and to radians and metres. */
export function poseRow(
  freedoms: readonly IPoseProblem.IFreedom[],
  { part, pair, value, unit, asked, tolerance, change, drifts }: IComparedRow,
  { statement, weight = 1, limit, spared = 0 }: IRowSource,
): IPoseRow {
  const [least, most] = [asked.least + spared, asked.most + spared];
  return {
    statement,
    pair,
    part,
    limit: limit ?? null,
    value,
    unit,
    tolerance,
    weight,
    lower: (least - value) / tolerance,
    upper: (most - value) / tolerance,
    change: Float64Array.from(
      freedoms,
      ({ scale }, unknown: number): number => (change[unknown]! * scale) / tolerance,
    ),
    along: null,
    rate: (value - least <= most - value ? asked.leastRate : asked.mostRate) / tolerance,
    drift: drifts ? change[freedoms.length]! / tolerance : null,
  };
}

/** What a compared number does not say of itself. */
interface IRowSource {
  /** Number of the statement, or -1. */
  readonly statement: number;

  /** Its weight. Absent, 1. */
  readonly weight?: number;

  /** What asks for the row where no statement does. */
  readonly limit?: IAutoMovieStagingOpponentLimit;

  /** Part of its present error that is not asked yet, where a far target is followed in parts. */
  readonly spared?: number;
}
