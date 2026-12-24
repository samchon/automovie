import type { IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";

/**
 * Play rows of values of the person `a`, the first one some seconds after the staging begins.
 *
 * Row number `n` is the moment `key<n>` of the act.
 */
export function playRows(id: string, start: number, rows: readonly [playRows.IRow, ...playRows.IRow[]]): IAutoMovieStagingGroup {
  const [first, ...others] = rows.map(([when, shown]) => ({ when, values: playRows.valuesOf(shown) }));
  return AutoMovieMotionPosture.play({
    id, location: here(), from: at(STAGE_START.id, start), body: "a", pace: { type: "keyed" }, keys: [first!, ...others],
  });
}

export namespace playRows {
  /** Weights of channels from 0 to 1 by their ids, and degrees of joints by `joint.axis`. */
  export type IShown = Readonly<Record<string, number>>;

  /** Seconds since the row before, and what shows then. */
  export type IRow = readonly [when: number, shown: IShown];

  /** What shows as values of a base of any person. */
  export function valuesOf(shown: IShown): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
    const [first, ...others] = Object.entries(shown).map(([key, value]): IAutoMovieStagingValue => {
      const [of, axis] = key.split(".") as [string, string?];
      return axis === undefined ? { of, value } : { of, axis, value };
    });
    return [first!, ...others];
  }
}
