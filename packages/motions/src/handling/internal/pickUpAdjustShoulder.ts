import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Actual holding shoulder through its same-body fixed-name reader, world
 * metres.
 */
export function pickUpAdjustShoulder(
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  read: ReturnType<typeof prepareHumanTrunkResolve>,
): IAutoMovieVector3 {
  return read(posture)[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!
    .worldPosition;
}
