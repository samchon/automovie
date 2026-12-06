import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootPivot } from "../foot-support/prepareHumanFootPivot";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IWalkReachStanceEnd } from "./IWalkReachStanceEnd";

/**
 * An end of a foot's sole: its world place, the foot pitched about it and its
 * place in the foot's frame.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter end: The heel or the ball of the foot.
 * Returns: The end.
 */
export function prepareWalkReachStanceEnd(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  end: "heel" | "mtp",
): IWalkReachStanceEnd {
  return {
    point: prepareHumanFootPoint(body, side, end),
    pivot: prepareHumanFootPivot(body, side, end),
    offset: prepareHumanFootOffset(body, side, end)(),
  };
}
