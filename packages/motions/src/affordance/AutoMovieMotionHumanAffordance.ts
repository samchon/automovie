import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTravelLeaf,
} from "@automovie/interface";

import { affordanceOperate } from "../internal/affordance/affordanceOperate";
import { humanTravelLeafOpenDoor } from "../internal/door-traversal/humanTravelLeafOpenDoor";

/** Action templates that work an object's affordances. */
export namespace AutoMovieMotionHumanAffordance {
  /**
   * Open an articulated door at its handle and hold the requested opening.
   *
   * @param context The performer, door, handle and leaf travel.
   * @returns The prepared step, handle contact and articulation drive.
   * @throws {AutoMovieMotionHumanRefusal} If the door or handle cannot follow the requested travel.
   */
  export function openDoor(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelLeaf.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return humanTravelLeafOpenDoor(context);
  }

  /**
   * Work a mechanism with the chosen hand, then recover.
   *
   * The mechanism sets the hand's path and the timing of the approach, stroke
   * and return. A loaded hinge lengthens the stroke to fit its force budget.
   * Each driven part keeps its final travel after release.
   *
   * @param context The performer, mechanism, hand and optional balance request.
   * @returns The prepared operation with its contacts and articulation drives.
   * @throws {AutoMovieMotionHumanRefusal} When the mechanism, reach or available
   *   hand force cannot admit the requested operation.
   * @mechanics delegated
   */
  export function operate(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return affordanceOperate(context);
  }
}
