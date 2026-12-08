import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadCorrections,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { HUMAN_HEAD_LANDMARKS_NONE } from "../internal/head/head-landmarks/HUMAN_HEAD_LANDMARKS_NONE";
import { humanHeadLandmarksAtTragion } from "../internal/head/head-landmarks/humanHeadLandmarksAtTragion";
import { humanHeadLandmarksCompile } from "../internal/head/head-landmarks/humanHeadLandmarksCompile";
import { humanHeadLandmarksLayout } from "../internal/head/head-landmarks/humanHeadLandmarksLayout";

/**
 * The head's landmark skeleton. From the neck ring and the public head inputs
 * it places, by their Farkas definitions and published relations, the landmarks
 * of the midline and beside it, and the stations and sizes the other pieces
 * read (`IAutoMovieHumanHeadLayout`), before any skin exists. Public Euclidean
 * chords close in the generating landmark plan; independent source-curve
 * observers check their actual downstream points. The retired radial head pass
 * still accepts its correction record, but is not the production view lane's
 * source or calibration loop.
 *
 * @evidence contracts/common.md#principled-implementation Public dimensions and declared anatomical/geometric conventions produce one shared landmark/layout record before source authoring.
 * @evidence contracts/common.md#clear-and-simple-design Canonical LS/LI own border chords; separate bulk priors and one regional sulcus owner avoid a profile-to-lip residual cycle.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Clinical cohort peaks do not become personal border targets, and no mixed-cohort coefficient or reference fit supplies direction.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes public distances, adopted placement conventions, the retired correction path and downstream source observations.
 * @evidence contracts/performance.md#efficient-algorithms Fixed-size landmark arithmetic and bounded natural spline preparations precede source builders.
 * @evidence contracts/performance.md#reuse-equivalent-work Head mass, lips and inner parts consume the same canonical record.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns its layout and compiled splines; no person cache is retained.
 */
export namespace AutoMovieHumanHeadLandmarks {
  /**
   * Prepare the prior's original profile and dorsum splines.
   *
   * @evidence contracts/common.md#principled-implementation Uses the engine natural spline on the prior's own knots.
   * @evidence contracts/common.md#clear-and-simple-design Returns those preparations with their unchanged prior.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No generated skin or person-indexed fit supplies the source.
   * @evidence contracts/common.md#meaningful-documentation States the two prepared owners.
   * @evidence contracts/performance.md#efficient-algorithms Two linear-size scalar spline preparations.
   * @evidence contracts/performance.md#reuse-equivalent-work All layout reads borrow the returned compiled prior.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the prior reference and its two preparations.
   */
  export function compile(
    prior: IAutoMovieHumanHeadPrior.IPrior | undefined = undefined,
  ): IAutoMovieHumanHeadCompiled {
    return humanHeadLandmarksCompile(prior);
  }

  /**
   * No correction: the original definitions' neutral legacy record.
   *
   * @evidence contracts/common.md#principled-implementation Identity entries preserve the generating input at the retired correction boundary.
   * @evidence contracts/common.md#clear-and-simple-design One record supplies layout's explicit default.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts This is neither a person fit nor new output calibration.
   * @evidence contracts/common.md#meaningful-documentation Names its neutral and legacy role.
   * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data evaluates no algorithm.
   * @evidence contracts/performance.md#reuse-equivalent-work Layout calls borrow this immutable policy record.
   * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Module retention is a fixed numeric record.
   */
  export const NONE = HUMAN_HEAD_LANDMARKS_NONE;

  /**
   * The person's landmarks, stations and sizes from the neck ring and the
   * inputs, before any view part, loft or skin join is constructed.
   *
   * @evidence contracts/common.md#principled-implementation Public Euclidean chords close on canonical LS/LI along the explicitly adopted Sn-Pg tangent convention; independent bulk priors no longer determine those directions or a host sulcus knot.
   * @evidence contracts/common.md#clear-and-simple-design A single record owns anatomical sites and source inputs; regional authors own their actual geometry.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses chords outside their material spans instead of changing inputs, inventing a mixed-cohort ratio or forcing clinical mean peaks.
   * @evidence contracts/common.md#meaningful-documentation The local datum comments distinguish the geometric direction convention from measured border direction and peak protrusion.
   * @evidence contracts/performance.md#efficient-algorithms Fixed-size datum arithmetic, one original median spline and two eye-source records; no loft or final realization occurs.
   * @evidence contracts/performance.md#reuse-equivalent-work The returned canonical sites and bulk priors are consumed directly by the mass and regional source builders.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the returned numeric layout and source splines; temporary knot lists do not enter a global cache.
   */
  export function layout(
    compiled: IAutoMovieHumanHeadCompiled,
    inputs: Pick<IAutoMovieHumanHeadInputs, "head" | "height" | "sex" | "fat">,
    neck: IAutoMovieHumanHeadNeck,
    scale: number,
    fix: IAutoMovieHumanHeadCorrections | undefined = undefined,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadLandmarksLayout(compiled, inputs, neck, scale, fix);
  }

  /**
   * Place the selected tragion height and retained t-n norm together. The base
   * half-width is the prior's declared t-t construction; the selected drop law
   * must not replace Y after X closed a different chord. Zygion retains its
   * declared share of that same forward depth.
   *
   * @evidence contracts/common.md#principled-implementation Solves the retained three-dimensional t-n chord with the actual selected height and cranial-base half-width.
   * @evidence contracts/common.md#clear-and-simple-design One immutable layout update supplies every downstream head curve.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No reference fit, stale-height X solve or compensating offset is retained; an impossible chord throws.
   * @evidence contracts/common.md#meaningful-documentation Distinguishes the retained norm and base-width convention from an individually measured tragion.
   * @evidence contracts/performance.md#efficient-algorithms One square root and a fixed-size layout copy.
   * @evidence contracts/performance.md#reuse-equivalent-work Composer and standalone readers use this same placement operation.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the returned layout; no generated geometry or global cache is retained.
   */
  export function atTragion(
    plan: IAutoMovieHumanHeadLayout,
    height: number,
  ): IAutoMovieHumanHeadLayout {
    return humanHeadLandmarksAtTragion(plan, height);
  }
}
