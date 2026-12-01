import type { IAutoMovieMotionHumanPreparedTrackBase } from "@automovie/interface";

import type { IHumanRetiming } from "./IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";

/*
 * A track's window, weight and mask moved in time.
 */
export function retimeHumanTrackBase(
  track: IAutoMovieMotionHumanPreparedTrackBase,
  { offset, scale }: IHumanRetiming,
): IAutoMovieMotionHumanPreparedTrackBase {
  return {
    from: offset + scale * track.from,
    to: offset + scale * track.to,
    ...(track.weight === undefined
      ? {}
      : { weight: retimeHumanCurve(track.weight, offset, scale) }),
    ...(track.mask === undefined
      ? {}
      : { mask: retimeHumanCurve(track.mask, offset, scale) }),
  };
}
