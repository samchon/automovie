import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
} from "@automovie/interface";

import { GESTURE_TRUNK_POSED_KINDS as TRUNK_POSED } from "./GESTURE_TRUNK_POSED_KINDS";
import type { IGestureStrokeInput } from "./IGestureStrokeInput";
import { carryGestureHandGoal as carried } from "./carryGestureHandGoal";
import { prepareGestureStrokeUpright } from "./prepareGestureStrokeUpright";

/**
 * A hand's goal at a share of the stroke.
 *
 * @param kind The gesture.
 * @param body The body.
 * @param side The hand.
 * @param cycles Stroke cycles.
 * @param region The authored face contact for the entire stroke.
 * @returns For the stroke share in [0, 1], 0 being the goal the preparation
 * reaches, and the instant's inputs, the goal.
 * @throws {Error} For a gesture that moves no hand, or `point` without a
 * target.
 */
export function prepareGestureHand(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  cycles: number,
  region: IAutoMovieMotionHumanGestureStroke.FaceRegion,
): (
  u: number,
  input: IGestureStrokeInput,
) => IAutoMovieMotionHumanGestureStroke.IHand {
  const upright: ReturnType<typeof prepareGestureStrokeUpright> =
    prepareGestureStrokeUpright(kind, body, side, cycles, region);
  const posed: boolean = TRUNK_POSED.includes(kind);
  return (
    u: number,
    input: IGestureStrokeInput,
  ): IAutoMovieMotionHumanGestureStroke.IHand =>
    carried(upright(u, input), input, posed);
}
