import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchEffectorWeights,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { humanTouchEffectorAxis } from "./humanTouchEffectorAxis";
import { humanTouchEffectorDirection } from "./humanTouchEffectorDirection";

/*
 * The effector's point relative to the wrist joint and its facing and along
 * directions, all in the hand's rest frame.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Returns: The point, metres, and two unit directions.
 */
export function humanTouchEffectorLocal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
): IAutoMovieMotionHumanTouchEffector.ILocalResult {
  const surface: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    effector.surface,
    effector.shape,
    effector.curl ?? 0,
  );
  const hand: number = body.measure.hand;
  let point: IAutoMovieVector3 = surface.point;
  for (const [name, share] of Object.entries(effector.tool ?? {}) as [
    keyof IAutoMovieMotionHumanTouchEffectorWeights,
    number,
  ][])
    point = AutoMovieEngineVector3.add(
      point,
      AutoMovieEngineVector3.scale(humanTouchEffectorAxis(side, name), share * hand),
    );
  return {
    point,
    normal:
      effector.facing === undefined
        ? surface.normal
        : humanTouchEffectorDirection(side, effector.facing),
    forward:
      effector.along === undefined
        ? surface.forward
        : humanTouchEffectorDirection(side, effector.along),
  };
}
