import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import type { pickUpPosture } from "./pickUpPosture";

/*
 * Actual holding shoulder through its same-body fixed-name reader, world
 * metres.
 */
export function pickUpAdjustShoulder(
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  read: ReturnType<typeof prepareHumanTrunkResolve>,
): IAutoMovieVector3 {
  return read(posture).get(`${side}UpperArm`)!.worldPosition;
}
