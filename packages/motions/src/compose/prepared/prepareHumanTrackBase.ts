import type { IAutoMovieMotionHumanPreparedTrackBase } from "@automovie/interface";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";

/*
 * A track's window and weight curve from its keys.
 */
export function prepareHumanTrackBase(
  keys: IHumanTrackKeys,
): IAutoMovieMotionHumanPreparedTrackBase {
  return {
    start: keys.from,
    end: keys.to,
    ...(keys.weight === undefined
      ? {}
      : { weight: prepareHumanCurve({ type: "scalar", keys: keys.weight }) }),
  };
}
