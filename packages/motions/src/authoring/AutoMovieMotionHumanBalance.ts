import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * The body's balance over its support: the support polygon, the centre of
 * mass and its extrapolation (Hof, Gazendam and Sinke 2005), the extrapolated
 * centre kept inside the support over a window, and a lean into a sustained
 * force.
 *
 * Balance is evaluated only on request or for a physical outcome (motion
 * laws, authoring.md "The root"); a law whose parameters declare a physical
 * window passes it to `keep`.
 */
export namespace AutoMovieMotionHumanBalance {
  /**
   * The support polygon of a posture: the convex hull of its bearing
   * contacts, world.
   *
   * @param context The occurrence's context.
   * @param props The posture.
   * @returns The polygon.
   */
  export function support(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.ISupportProps,
  ): IAutoMovieMotionHumanBalance.IPolygon {
    return pendingAuthoringMember("AutoMovieMotionHumanBalance.support", "M2", [context, props]);
  }

  /**
   * The centre of mass and its extrapolation `x + v / omega`, with
   * `omega = sqrt(g / l)` for the leg length `l`.
   *
   * @param context The occurrence's context.
   * @param props The posture and the centre's velocity.
   * @returns The centre, its extrapolation and omega.
   */
  export function centre(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.ICentre,
  ): IAutoMovieMotionHumanBalance.ICentred {
    return pendingAuthoringMember("AutoMovieMotionHumanBalance.centre", "M2", [context, props]);
  }

  /**
   * The extrapolated centre kept inside the support by at least
   * `balance.margin` over a window: a `balance`-stage modifier shifting the
   * hips or the trunk by the least amount.
   *
   * Refuses with `base` (axis `by`) when no shift within the joint limits
   * keeps the centre inside without a step.
   *
   * @param context The occurrence's context.
   * @param props The phases, the shifted part and the window.
   * @returns The part.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.IKeep<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanBalance.keep", "M2", [context, props]);
  }

  /**
   * A lean into a sustained force, so the force's moment is met by the body
   * weight's: about the ankles for a partner's `load` or a stated `force`
   * (pushing a cart, steadying a ladder), about the hips for a carried
   * `weight` (a load hung at the hands, after Winter's segment tables).
   *
   * Refuses with `base` (axis `force`) when no lean within the joint limits
   * balances it.
   *
   * @param context The occurrence's context.
   * @param props The phases, the force and the window.
   * @returns The part.
   */
  export function leanInto<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.ILeanInto<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanBalance.leanInto", "M2", [context, props]);
  }
}
