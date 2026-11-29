import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Repeats a stroke a whole number of times over a window: a wave, a hammer, a
 * saw, a stir, a screwdriver's twist, a hose's sweep, a handshake's pump.
 *
 * Each cycle is minimum-jerk; the cycles' period is scaled by the body
 * (Froude) unless the window fixes it. The amplitude may follow a `sine2`
 * envelope and vary by skill through the variation owner, 12 % for a novice
 * to 3 % for an expert (Bril et al. 2010).
 */
export namespace AutoMovieMotionHumanRepeat {
  /**
   * A stroke repeated `count` times over a window, each cycle's decisive
   * point named `<events><n>` when a prefix is given.
   *
   * Refuses with `parameter` (axis `count`) for a count the window cannot
   * hold at the limb's rate limits, and with `reach` where a stroke's goal
   * lies beyond the limb.
   *
   * @param context The occurrence's context.
   * @param props The phases, the stroke, the count, the window, the envelope
   *   and the events prefix.
   * @returns The part.
   */
  export function of<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanRepeat.of", "L30", [context, props]);
  }

  /**
   * How long a stroke repeated `count` times lasts at a pace (the defaults key
   * `repeat.speed` when absent), seconds, so a law's phases read it without
   * arithmetic.
   *
   * @param context The occurrence's context.
   * @param props The stroke, the count and the pace.
   * @returns Seconds.
   */
  export function length(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.ILength,
  ): number {
    return pendingAuthoringMember("AutoMovieMotionHumanRepeat.length", "L30", [context, props]);
  }

  /**
   * Where a stroke starts, as a frame target an approach goal can take.
   *
   * @param context The occurrence's context.
   * @param props The stroke.
   * @returns The first point's frame.
   */
  export function start(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IStart,
  ): IAutoMovieMotionFrameTarget {
    return pendingAuthoringMember("AutoMovieMotionHumanRepeat.start", "L30", [context, props]);
  }
}
