import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * The body's joint ranges, the one source every fit and every check reads, and
 * their narrowing over a window.
 *
 * A spherical joint is bounded by a swing region and a twist interval
 * (Dobrowolski 2015; Baerlocher and Boulic 2001), a hinge by one interval, and
 * any axis may be locked. The ranges are the engine's humanoid range of motion
 * for this body.
 */
export namespace AutoMovieMotionHumanLimits {
  /**
   * The body's joint ranges.
   *
   * @param context The occurrence's context.
   * @returns The ranges.
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanLimits {
    return pendingAuthoringMember("AutoMovieMotionHumanLimits.of", "L39", [context]);
  }

  /**
   * Joint ranges narrowed over a window (a cast, a tight sleeve, an injury):
   * every fit in the act measures against the narrowed ranges. Ranges only
   * shrink.
   *
   * Refuses with `parameter` (axis `joints.<bone>`) for a range that widens
   * the body's own.
   *
   * @param context The occurrence's context.
   * @param props The phases, the narrowed ranges and the window.
   * @returns The part.
   */
  export function narrow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLimits.INarrow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanLimits.narrow", "L39", [context, props]);
  }
}
