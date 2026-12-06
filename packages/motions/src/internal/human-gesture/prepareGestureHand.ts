import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
} from "@automovie/interface";
import { prepareGestureStrokeUpright } from "./prepareGestureStrokeUpright";
import type { IGestureStrokeInput } from "./IGestureStrokeInput";
import { carryGestureHandGoal as carried } from "./carryGestureHandGoal";
import { GESTURE_TRUNK_POSED_KINDS as TRUNK_POSED } from "./GESTURE_TRUNK_POSED_KINDS";

/**
 * A hand's goal at a share of the stroke.
 * Parameter kind: The gesture.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter cycles: Stroke cycles.
 * Returns: For the stroke share in [0, 1], 0 being the goal the preparation
 * reaches, and the instant's inputs, the goal.
 * For a gesture that moves no hand, or `point` without a
 * target.
 */
export function prepareGestureHand(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  cycles: number,
): (
  u: number,
  input: IGestureStrokeInput,
) => IAutoMovieMotionHumanGestureStroke.IHand {
  const upright: ReturnType<typeof prepareGestureStrokeUpright> =
    prepareGestureStrokeUpright(kind, body, side, cycles);
  const posed: boolean = TRUNK_POSED.includes(kind);
  return (
    u: number,
    input: IGestureStrokeInput,
  ): IAutoMovieMotionHumanGestureStroke.IHand =>
    carried(upright(u, input), input, posed);
}
