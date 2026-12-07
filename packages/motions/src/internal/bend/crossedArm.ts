import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IArm } from "./IArm";

/**
 * One arm's fixed geometry on the quiet stance.
 */
export function crossedArm(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): IArm {
  const left: boolean = side === "left";
  const shoulder: IAutoMovieVector3 = bones[
    left
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones[
    left
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm
  ]!.worldPosition;
  const palm: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "palm",
    "relaxed",
  )();
  return {
    shoulder,
    upper: AutoMovieEngineVector3.distance(elbow, shoulder),
    lower: AutoMovieEngineVector3.distance(
      bones[
        left
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!.worldPosition,
      elbow,
    ),
    outward: { x: left ? 1 : -1, y: 0, z: 0 },
    palm,
    radius: body.measure.upperArmRadius,
  };
}
