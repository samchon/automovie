import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";

/*
 * The shoulder joint of an arm in a posture, world metres.
 */
export function pickUpPostureShoulder(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  return resolveHumanTrunk(
    context.body,
    posture,
    undefined,
    undefined,
    new Set<AutoMovieHumanoidBone>([`${side}UpperArm`]),
  ).get(`${side}UpperArm`)!.worldPosition;
}
