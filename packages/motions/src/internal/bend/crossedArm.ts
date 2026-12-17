import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IArm } from "./IArm";
import { limbRadius } from "./limbRadius";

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
      ? AutoMovieCoreBoneIndex.leftUpperArm
      : AutoMovieCoreBoneIndex.rightUpperArm
  ]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones[
    left
      ? AutoMovieCoreBoneIndex.leftLowerArm
      : AutoMovieCoreBoneIndex.rightLowerArm
  ]!.worldPosition;
  const palm: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "palm",
    "relaxed",
  )();
  return {
    shoulder,
    upper: AutoMovieCoreVector3.distance(elbow, shoulder),
    lower: AutoMovieCoreVector3.distance(
      bones[
        left
          ? AutoMovieCoreBoneIndex.leftHand
          : AutoMovieCoreBoneIndex.rightHand
      ]!.worldPosition,
      elbow,
    ),
    outward: { x: left ? 1 : -1, y: 0, z: 0 },
    palm,
    radius: body.measure.upperArmRadius,
    forearm: limbRadius(
      body,
      left ? "leftLowerArm" : "rightLowerArm",
      left ? "leftHand" : "rightHand",
    ),
  };
}
