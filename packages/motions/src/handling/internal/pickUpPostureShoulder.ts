import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The shoulder joint of an arm in a posture, world metres.
 */
export function pickUpPostureShoulder(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  return resolveHumanTrunk(context.body, posture, undefined, [
    `${side}UpperArm`,
  ])[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
}
