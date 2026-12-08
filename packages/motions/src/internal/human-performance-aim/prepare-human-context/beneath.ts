import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { retimeHumanPart } from "../../prepared-motion-travel/retimeHumanPart";

/**
 * The carrier's motion on the overlay's own seconds.
 */
export function beneath(
  carrier: IAutoMovieMotionHumanSegment,
  start: number,
): IAutoMovieMotionHumanPreparedPart {
  return {
    ...carrier.motion,
    tracks: retimeHumanPart(
      { ...carrier.motion, forces: [] },
      {
        offset: carrier.offset - start,
        scale: 1,
        sourceEnd: carrier.motion.end,
        targetEnd: carrier.motion.end,
      },
    ).tracks,
  };
}
