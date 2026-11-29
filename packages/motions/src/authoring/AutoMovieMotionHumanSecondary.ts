import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanSecondary,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Lets a chain follow its driver with closed-form damped motion: hair, a
 * ponytail, a hanging strap, a relaxed hand's follow-through.
 *
 * Each link is an exact damped harmonic oscillator driven by its parent's
 * motion, evaluated piecewise exact under a piecewise-linear drive (Franklin,
 * Powell and Workman 1998; engine `dampedOscillator`), so the result does not
 * depend on the sampling step and no state carries from one sample to the
 * next. Colliders are honoured by a memoryless projection of that result.
 */
export namespace AutoMovieMotionHumanSecondary {
  /**
   * A chain following its driver over a window; a `layer`-stage modifier.
   *
   * @param context The occurrence's context.
   * @param props The phases, the chain, the driver, the frequency, the
   *   damping and the window.
   * @returns The part.
   */
  export function follow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanSecondary.IFollow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanSecondary.follow", "A4", [context, props]);
  }
}
