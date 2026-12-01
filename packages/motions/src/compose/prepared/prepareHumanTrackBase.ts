import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";

/*
 * A track's window and weight curve from its keys.
 */
export function prepareHumanTrackBase(
  keys: IHumanTrackKeys,
): IAutoMovieMotionHumanPreparedTrack.IBase {
  return {
    from: keys.from,
    to: keys.to,
    ...(keys.weight === undefined
      ? {}
      : { weight: prepareHumanCurve({ type: "scalar", keys: keys.weight }) }),
  };
}
