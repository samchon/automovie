import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadCaliperClose } from "../internal/head/head-caliper/humanHeadCaliperClose";

/**
 * The retained posterior shape's reach closes the maximum cranial caliper, not
 * just the chord at its horizontal-tangent reference height.
 *
 * @evidence contracts/common.md#principled-implementation Uses the actual metre-declared posterior source, the engine's fixed-chart squared-distance candidates and separate closed-domain boundaries, following MIT Patrikalakis-Maekawa-Cho section 7.2.1 and ANSUR's moving posterior caliper tip.
 * @evidence contracts/common.md#clear-and-simple-design One scalar dimension is solved before the final mass and its neighbours are composed; two source basis records share the existing linear reach family.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Contains no private polynomial evaluator, mesh read, reference fit, endpoint clamp or change to the independent public length.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes the selected posterior cranial domain, verified fixed chart, numerical candidates and unfinished whole anatomical/visual acceptance.
 * @evidence contracts/performance.md#efficient-algorithms Prepares two bare mass sources once, then only a scalar original curve and bounded-degree distance candidates per reach iteration; no loft, feature or full figure is rebuilt inside the solve.
 * @evidence contracts/performance.md#reuse-equivalent-work Reuses the original source partition, pole parameter and linear reach basis across actual bracket/root trials.
 * @evidence contracts/performance.md#bound-retention-and-release-resources All temporary views, prepared curves and candidate arrays are call-owned; only the resulting layout survives.
 */
export namespace AutoMovieHumanHeadCaliper {
  /**
   * Close L on the actual posterior cranial source after tragion placement. The
   * domain runs from that retained cranial-base station to the crown; it
   * excludes the neck but is a construction region, not an anatomical boundary
   * equation supplied by the caliper protocol. Numerical roots are candidates,
   * not an interval certificate.
   *
   * @evidence contracts/common.md#principled-implementation BackProfile and natural/shared-jet interpolation are linear in reach at fixed source knots, parameter and explicit-jet pattern. Two actual source records therefore define that family, and the engine reads every candidate and boundary in the same fixed calibration-mm graph.
   * @evidence contracts/common.md#clear-and-simple-design Returns a new layout with closed reach and its updated retained tape proxy, leaving original construction and independent observation to the existing callers.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses an unsupported frame, changed partition/parameter/jet pattern, nonlinear range admission or failed distance query rather than sampling a replacement or selecting a named point as the maximum.
   * @evidence contracts/common.md#meaningful-documentation States the chosen domain, linear-family premise, fixed-chart verification, numerical boundary and zero-reach bracketing member that is never emitted as a part.
   * @evidence contracts/performance.md#efficient-algorithms Two source preparations precede the existing bounded bracket and at most64 bracketed Illinois trials on one dimension, followed by the actual maximum-distance residual admission.
   * @evidence contracts/performance.md#reuse-equivalent-work The bracket and solve share the same canonical basis and target; final composition builds and lofts the result once.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns only a caller-owned layout; temporary source families have no global registry or cache.
   */
  export function close(
    plan: IAutoMovieHumanHeadLayout,
    bottom?: number,
    faceExponent?: number,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadCaliperClose(plan, bottom, faceExponent);
  }
}
