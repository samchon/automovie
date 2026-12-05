import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, AutoMovieHumanSide, IAutoMovieMotionHumanHand, IAutoMovieResolvedBone } from "@automovie/interface";
import * as humanFrameScope from "../reference-frames/humanFrameScope";

/** The hand's wrist point and rotation on the entry pose. */
export function entryHand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanHand.IWrist {
  const bone: IAutoMovieResolvedBone = humanFrameScope.preparePosed(
    context.body,
  )(context.entry.posture)[
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand
  ]!;
  return { point: bone.worldPosition, rotation: bone.worldRotation };
}
