import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Moves the body's support in whole steps: travelling to a root frame,
 * catching a push with capture steps, and choosing a base pose that brings a
 * set of goals within reach.
 *
 * A normal step is `step.length` of stature (0.41, Murray, Drought and Kory
 * 1964; Grieve and Gear 1966), the first and last shortened to
 * `step.firstShare`; the weight moves to the landing foot before the trailing
 * foot lifts, and the swinging sole clears the ground by `step.clearance`.
 */
export namespace AutoMovieMotionHumanStep {
  /**
   * Travel to a root frame in whole steps over a window, facing its heading
   * on arrival.
   *
   * Refuses with `base` (axis `target`) when the entry has no planted foot.
   *
   * @param context The occurrence's context.
   * @param props The phases, the target and the window.
   * @returns The part.
   */
  export function toward<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IToward<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanStep.toward", "M2", [context, props]);
  }

  /**
   * A push caught with capture steps: when the extrapolated centre of mass
   * (Hof 2005) leaves the support, steps land at the capture point (Pratt et
   * al. 2006); no step when the base absorbs the push.
   *
   * @param context The occurrence's context.
   * @param props The phases, the impulse and its instant.
   * @returns The part.
   */
  export function capture<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ICapture<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanStep.capture", "M2", [context, props]);
  }

  /**
   * The first candidate stance that brings every goal within reach: staying,
   * or one adjustment step (Vahrenkamp et al. 2013, base pose selection).
   *
   * Refuses with `reach` (axis `goals`) when no candidate does.
   *
   * @param context The occurrence's context.
   * @param props The goals and the candidates in order.
   * @returns The chosen stance.
   */
  export function stance(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IStanceProps,
  ): IAutoMovieMotionHumanStep.IStance {
    return pendingAuthoringMember("AutoMovieMotionHumanStep.stance", "M2", [context, props]);
  }
}
