import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanTrace,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Moves an effector along a path: writing, wiping, sawing, stirring, a sleeve
 * drawn along an arm.
 *
 * The path's segments are joined minimum-jerk with matched rate and
 * acceleration (Flash and Hogan 1985) and retimed by TOPP-RA within the
 * effector's rate limits (Pham and Pham 2018). A held prop's site may be the
 * effector, the hand following through the custody offset. A path on a
 * partner's body is read live.
 */
export namespace AutoMovieMotionHumanTrace {
  /**
   * An effector moved along a path over a window, holding the given contact
   * (a slab for writing or wiping), a pen-up segment lifting by `lift`.
   *
   * Refuses with `reach` (axis `path`) at the first point the limb cannot
   * reach.
   *
   * @param context The occurrence's context.
   * @param props The phases, the effector, the path, its frame, the contact
   *   and the window.
   * @returns The part.
   */
  export function along<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IAlong<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanTrace.along", "L32", [context, props]);
  }

  /**
   * Where a path starts, as a frame target an approach goal can take (and an
   * aimed time read from).
   *
   * @param context The occurrence's context.
   * @param props The path and its frame.
   * @returns The first point's frame.
   */
  export function start(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IStart,
  ): IAutoMovieMotionFrameTarget {
    return pendingAuthoringMember("AutoMovieMotionHumanTrace.start", "L32", [context, props]);
  }
}
