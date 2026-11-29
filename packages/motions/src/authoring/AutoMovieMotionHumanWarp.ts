import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanWarp,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Aligns an authored motion to a target that may move, over a window, without
 * re-deriving the motion: motion warping (Witkin and Popović 1995; Unreal's
 * Motion Warping).
 *
 * A `displace` warp adds the displacement between the motion's end and the
 * target by the minimum-jerk profile, so no velocity or acceleration step
 * appears at either end; a `skew` warp skews the remaining motion so it ends
 * on the target; a `scale` warp scales it. The mask weighs each axis (Unity's
 * `MatchTargetWeightMask`); the rotation matches the target's or faces it.
 */
export namespace AutoMovieMotionHumanWarp {
  /**
   * The root, or a named bone of the motion, aligned to a target by an
   * instant; a `warp`-stage modifier.
   *
   * @param context The occurrence's context.
   * @param props The phases, the target, the point, the window, the mode and the mask.
   * @returns The part.
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IRoot<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanWarp.root", "L30", [context, props]);
  }

  /**
   * An effector's authored path aligned to a target over a window, the
   * displacement added in the chosen frame and the limb refitted to the warped
   * path; a `reach`-stage modifier.
   *
   * @param context The occurrence's context.
   * @param props The phases, the effector, the target, the window, the frame,
   *   the mode and the mask.
   * @returns The part.
   */
  export function effector<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IEffector<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanWarp.effector", "L30", [context, props]);
  }
}
