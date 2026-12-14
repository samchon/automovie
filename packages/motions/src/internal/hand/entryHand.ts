import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareHumanPostureBones } from "../reference-frames/prepareHumanPostureBones";

/** The hand's wrist point and rotation on the entry pose. */
export function entryHand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanHand.IWrist {
  const bone: IAutoMovieResolvedBone = prepareHumanPostureBones(
    context.body,
  )(context.entry.posture)[
    side === "left"
      ? AutoMovieCoreBoneIndex.leftHand
      : AutoMovieCoreBoneIndex.rightHand
  ]!;
  return { point: bone.worldPosition, rotation: bone.worldRotation };
}
