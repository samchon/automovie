import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTouchEffectorLocal } from "./humanTouchEffectorLocal";

/*
 * Where an effector is on a displayed pose, world metres.
 * Parameter body: The body.
 * Parameter bones: The pose's resolved bones.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Returns: The point.
 */
export function humanTouchEffectorPoint(
  body: IAutoMovieMotionHumanBody,
  bones: readonly (
    | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
    | undefined
  )[],
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
): IAutoMovieVector3 {
  const hand = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  return AutoMovieEngineVector3.add(
    hand.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      hand.worldRotation,
      humanTouchEffectorLocal(body, side, effector).point,
    ),
  );
}
