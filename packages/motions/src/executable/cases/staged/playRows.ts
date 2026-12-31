import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type * as iShown from "../../../internal/expression/IShown";
import { still } from "../../../internal/expression/still";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionExpression } from "../../../templates/expression/expressive/AutoMovieMotionExpression";

/**
 * Play rows of values of the person `a`, the first one some seconds after the staging begins.
 *
 * Row number `n` is the moment `key<n>` of the act.
 */
export function playRows(id: string, start: number, rows: readonly [playRows.IRow, ...playRows.IRow[]]): IAutoMovieStagingGroup {
  const [first, ...others] = rows.map(([when, shows]) => ({ when, shows }));
  return AutoMovieMotionExpression.play({
    id, location: here(), from: at(STAGE_START.id, start), body: "a", pace: { type: "keyed" }, keys: [first!, ...others],
  });
}

export namespace playRows {
  export type IShown = iShown.IShown;

  /** What shows once: it comes, stays and goes again, each in so many seconds. */
  export function once(id: string, start: number, shown: IShown, [comes, stays, goes]: readonly [comes: number, stays: number, goes: number]): IAutoMovieStagingGroup {
    return playRows(id, start, [[0, still(shown)], [comes, shown], [stays, shown], [goes, still(shown)]]);
  }

  /** Seconds since the row before, and what shows then. */
  export type IRow = readonly [when: number, shown: IShown];
}
