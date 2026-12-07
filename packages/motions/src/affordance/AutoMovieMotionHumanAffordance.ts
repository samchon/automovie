import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { affordanceOperate } from "../internal/affordance/affordanceOperate";

/** Action templates that work an object's affordances. */
export namespace AutoMovieMotionHumanAffordance {
  /**
   * Work a mechanism with the chosen hand, then recover.
   *
   * The mechanism sets the hand's path and the timing of the approach, stroke
   * and return. Each driven part keeps its final travel after release.
   *
   * @param context The performer, mechanism, hand and optional balance request.
   * @returns The prepared operation with its contacts and articulation drives.
   * @throws {AutoMovieMotionHumanRefusal} When the mechanism or reach cannot
   *   admit the requested operation.
   * @mechanics delegated
   */
  export function operate(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return affordanceOperate(context);
  }
}
