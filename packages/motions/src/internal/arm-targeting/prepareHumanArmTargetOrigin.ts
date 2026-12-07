import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";

/**
 * Prepare where a hand surface is on a pose, as an origin the hand leaves from
 * and returns to in a floor frame.
 *
 * @param body The body.
 * @param side The hand.
 * @param surface The surface.
 * @returns The origin's reader, at the pose's resolved bones and the
 *   performer's floor frame at that pose: the surface's point in the frame,
 *   and the hand's turn relative to the frame's heading.
 */
export function prepareHumanArmTargetOrigin(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
): (
  bones: readonly (
    | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
    | undefined
  )[],
  frame: IAutoMovieMotionHumanFrame,
) => IAutoMovieMotionHumanArmTarget.IOrigin {
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const handFrame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, surface, "relaxed");
  return (
    bones: readonly (
      | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
      | undefined
    )[],
    frame: IAutoMovieMotionHumanFrame,
  ): IAutoMovieMotionHumanArmTarget.IOrigin => ({
    point: prepareHumanFrameLocal(frame)(handFrame(bones).point),
    rotation: AutoMovieEngineQuaternion.multiply(
      humanFrameTurn(-frame.yaw),
      bones[hand]!.worldRotation,
    ),
  });
}
