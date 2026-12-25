import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { IShown as Shown } from "../../../internal/expression/IShown";
import { still } from "../../../internal/expression/still";
import { valuesOf } from "../../../internal/expression/valuesOf";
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
  const [first, ...others] = rows.map(([when, shown]) => ({ when, values: valuesOf("a", shown) }));
  return AutoMovieMotionPosture.play({
    id, location: here(), from: at(STAGE_START.id, start), body: "a", pace: { type: "keyed" }, keys: [first!, ...others],
  });
}

export namespace playRows {
  export type IShown = Shown;

  /** What shows once: it comes, stays and goes again, each in so many seconds. */
  export function once(id: string, start: number, shown: IShown, [comes, stays, goes]: readonly [comes: number, stays: number, goes: number]): IAutoMovieStagingGroup {
    return playRows(id, start, [[0, still(shown)], [comes, shown], [stays, shown], [goes, still(shown)]]);
  }

  /** Seconds since the row before, and what shows then. */
  export type IRow = readonly [when: number, shown: IShown];
}
