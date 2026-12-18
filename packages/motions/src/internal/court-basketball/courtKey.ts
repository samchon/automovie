import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

import { armLengths } from "../throwing/armLengths";
import { BASKETBALL_SHOULDER_FRAME } from "./BASKETBALL_SHOULDER_FRAME";
import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/** A key before the shoulders, in the palm's attitude. */
export function courtKey(
  side: AutoMovieHumanSide,
  key: IBasketballGoalSpec,
  outward: IAutoMovieMotionFrameTargetProportional.IDistance,
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: {
      type: "proportional",
      of: BASKETBALL_SHOULDER_FRAME,
      x: { ...armLengths(side === "left" ? key.x : -key.x), ...outward },
      y: armLengths(key.y),
      z: armLengths(key.z),
    },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: key.palm },
  };
}
