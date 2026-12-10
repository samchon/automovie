import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRitual,
} from "@automovie/interface";

import { standingTransitionsGenuflect } from "../internal/standing-transitions/standingTransitionsGenuflect";
import { touchSignOfCross } from "../internal/touch-contact/touchSignOfCross";

/** Devotional acts: the sign of the cross and the genuflection. */
export namespace AutoMovieMotionHumanRitual {
  /**
   * Make the sign of the cross with the fingertips of one hand.
   *
   * The pad of the middle finger, the fingers held flat together, touches the
   * forehead, the sternum and both shoulders in that order: the Latin rite
   * crosses the shoulders left then right, the Byzantine rite right then left.
   * Each region is met within its touch region, where the arm stops before
   * the next. The reach to the forehead and each movement between regions are
   * aimed movements timed by the performer's Fitts law over the measured
   * distance (`AutoMovieMotionHumanVariation.accuracy`), so a novice signs
   * more slowly; the arm then comes back over the free transport of its
   * reach. The base holds the entry, standing, sitting or kneeling.
   *
   * Events: `forehead`, `sternum`, `shoulderLeft` and `shoulderRight` as each
   * is touched. The act ends with the arm back at rest; cut from its end.
   *
   * @param context The occurrence, the signing hand (the right when absent)
   *   and the rite (Latin when absent).
   * @returns The prepared reach, the four touches and the return.
   * @throws {AutoMovieMotionHumanRefusal} `reach` when the hand cannot reach a
   *   region.
   * @mechanics delegated
   */
  export function signOfCross(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.ISignOfCross>,
  ): IAutoMovieMotionHumanPrepared {
    return touchSignOfCross(context);
  }

  /**
   * Genuflect: the right knee down to the floor beside the left heel, then up
   * at once (General Instruction of the Roman Missal, no. 274).
   *
   * A row of `AutoMovieMotionHumanEveryday.kneel` on one knee, the right: the
   * knee lands on the floor under the right hip joint, level with the left
   * heel (the left ankle's `heel` behind it, `hipHalfWidth` to the right of
   * the body's middle), the left foot staying planted, and the body rises
   * with no hold. Its timing, refusals and checks are the kneel's. For a
   * genuflection signed with the cross, play `signOfCross` first.
   *
   * Events: the kneel's, `stepBack` at the start, `kneeContact`, `settled`,
   * `kneeOff` and `stood`.
   *
   * @param context The occurrence, standing, and its manner.
   * @returns The prepared kneel and rise.
   * @throws {AutoMovieMotionHumanRefusal} As
   *   `AutoMovieMotionHumanEveryday.kneel` refuses, `reach` when the left
   *   leg cannot keep its foot with the knee down beside it.
   * @mechanics delegated
   */
  export function genuflect(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.IGenuflect>,
  ): IAutoMovieMotionHumanPrepared {
    return standingTransitionsGenuflect(context);
  }
}
