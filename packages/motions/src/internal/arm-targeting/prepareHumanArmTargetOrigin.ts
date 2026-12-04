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
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/*
 * What an arm primitive is given: a hand surface's target, the origin the hand
 * leaves from and returns to, and the wrist goal the two make.
 *
 * The members are `AutoMovieMotionHumanArm`'s, which names them; they live here
 * so the carry, the move and the phrases read them without reading each other.
 */

/*
 * Where a hand surface is on a pose, as an origin in a floor frame.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The surface.
 * Returns: The origin's reader, at the pose's resolved bones and the performer's
 * floor frame at that pose.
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
