import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
} from "@automovie/interface";

import { HumanHandTarget } from "../../posture/internal/HumanHandTarget";

/*
 * The arm target that lays a hand surface on a place: the surface's point on
 * the place's point and its normal against the place's normal.
 * Parameter body: The body.
 * Parameter posture: The posture that carries the elbow's hint and the heading.
 * Parameter side: The hand.
 * Parameter place: The place.
 * Parameter options: The surface, the shape, the forward, the bend and the curl.
 * Returns: The target.
 */
export function humanTargetHand(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> &
    Partial<Pick<IAutoMovieMotionHumanPosture, "pitch" | "roll">>,
  side: AutoMovieHumanSide,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  options: IAutoMovieMotionHumanTarget.IHand = {},
): IAutoMovieMotionHumanArmTarget.ITarget {
  return HumanHandTarget(body, posture, side, place, options);
}
