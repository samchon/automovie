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
 * Parameter context: The action's context.
 * Parameter side: The arm.
 * Returns: The shoulder at a posture.
 */
export function preparePickUpPostureShoulder(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bone: `${AutoMovieHumanSide}UpperArm` = `${side}UpperArm`;
  const index: number = AutoMovieEngineBoneIndex[bone];
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    resolveHumanTrunk(context.body, posture, undefined, [bone])[index]!
      .worldPosition;
}
