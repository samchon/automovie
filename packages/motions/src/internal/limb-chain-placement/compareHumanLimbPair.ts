import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
} from "@automovie/interface";

import { compareHumanPose } from "../arm-trajectory/mirror-order/compareHumanPose";
import { compareHumanLimbGoal } from "./compareHumanLimbGoal";

/**
 * A paired-arm problem against its mirror image, in their total order.
 *
 * The order is that of the root, the joints sorted by name with each angle
 * (`compareHumanPose`), the left goal and then the right goal
 * (`compareHumanLimbGoal`). It reads the records in place and builds no key, so
 * it stops at the first member that differs. The order reverses when the two
 * are exchanged, so of a posture and its distinct mirror image exactly one
 * comes first.
 * Parameter original: The pose before the arms.
 * Parameter goals: Its arms' goals.
 * Parameter image: The other pose.
 * Parameter reflected: The other pose's goals.
 * Returns: -1 where the original is first, 1 where the other is, 0 where they
 *   tie.
 */
export function compareHumanLimbPair(
  original: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  image: IAutoMoviePose,
  reflected: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
): number {
  return (
    compareHumanPose(original, image) ||
    compareHumanLimbGoal(goals.left, reflected.left) ||
    compareHumanLimbGoal(goals.right, reflected.right)
  );
}
