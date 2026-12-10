import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { rest as restPlacementRest } from "../internal/rest-placement/rest";

/**
 * Standing with the hands at rest places (`IAutoMovieMotionHumanRest`).
 */
export namespace AutoMovieMotionHumanRest {
  /**
   * The hands moved to their rest places and held: in the front pockets, on
   * the hips, arms crossed, clasped in front or behind, behind the head, the
   * chin on a fist, or a palm under the other elbow
   * (`IAutoMovieMotionHumanRest.IParams`).
   *
   * Every place is an effector goal on the performer's own body, so it rides
   * the body: breathing and sway carry the hands, and a laid hand touches the
   * skin rather than sinking into it. Each hand reaches its place
   * (`AutoMovieMotionHumanReach`), holds for `hold` seconds and stays there
   * until the next action. Hands clasped behind the back first hang beside
   * the thighs (`lowered`). It is performed over a stand, or over a carried
   * body such as a walk, taking only the arms.
   *
   * @param context The occurrence, with the places and hold bound.
   * @returns The prepared rest.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `rest` when a paired
   *   place names one hand only, when `elbowSupport` lacks the other hand at
   *   `chinRest`, or when the hold is not positive; `reach` when a hand cannot
   *   reach its place.
   * @mechanics local the rest goals' places on the body, the crossed arms'
   *   order and the hands' pass at the sides (`restGoal`, `crossingPort`,
   *   `hangingPort`, `elbowOf`)
   */
  export function rest(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return restPlacementRest(context);
  }
}
