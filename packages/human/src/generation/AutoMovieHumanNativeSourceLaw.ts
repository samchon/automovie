import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";
import type { AutoMovieHumanNativeScaleProfile } from "./AutoMovieHumanNativeScaleProfile";
import { humanNativeSourceLawCreate } from "../internal/conic/native-source-law/humanNativeSourceLawCreate";
import { humanNativeSourceLawTranslate } from "../internal/conic/native-source-law/humanNativeSourceLawTranslate";


/**
 * One directional native source definition from complete native source
 * controls, under a constant scale or a station-varying one.
 *
 * Constant scale: coordinate functions scale exactly. A changed tangent-angle
 * law is a native shared-jet quintic through the transformed original knots,
 * with its actual derivatives there; it is not claimed the exact nonlinear
 * angular pullback between knots. Uniform scale retains the original
 * angle/fullness functions.
 *
 * Station-varying scale (a profile that carries its jet and is not constant):
 * the scale applies to the source function, not to the family's knots. Each
 * coordinate becomes c(s)·f(s) with c the scale of its direction, and its 2-jet
 * follows the product rule from the scale's own jet. Each tangent angle becomes
 * atan2(b(s) sin θ(s), a(s) cos θ(s)) with the chain rule through a, b and θ.
 * Shoulders are affine invariants and stay the original's. Every original knot
 * keeps its site, and each break of the scale law inside the domain becomes a
 * knot of its own, so the law's C2 joins are represented exactly and a site
 * junction reads the same value and jets as this source to binary64 rounding.
 *
 * Scaling centre (optional): the scale acts about the line e(s) the consumer
 * passes, not about the path point. Each coordinate becomes e(s) + c(s)·(f(s)
 * - e(s)) along its own chart direction (AutoMovieHumanNativeScaleCentre.apply,
 * with all three jets in the outline's parameter), for the four extremes, the
 * touch offsets and every piece point; the line's breaks become knots like the
 * scale's. A tangent angle is a direction, which a translation leaves alone, so
 * its transform is the same about any centre, and shoulders stay the
 * original's. A constant ratio about a centre is still a station function and
 * takes this path; a ratio of exactly 1 returns the original outlines, and no
 * centre is the law above, number for number. The source must carry touch
 * offsets, and at a closing pole, where every radial coordinate is 0, the
 * centre must stand on the path or the ratio be 1: both are refused
 * otherwise.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Affine coordinate scaling carries every extreme, touch and split point. atan2(b*sin(theta),a*cos(theta)) with analytic first/second chain rules defines the new tangent knots and preserves the original winding branch. A varying scale uses the product rule g' = c'f + cf', g'' = c''f + 2c'f' + cf'' in the outline's own parameter, with the station chain rule c_x = c' s_x, c_xx = c'' s_x^2 + c' s_xx.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One complete-source pass retains actual scalar parameters, cap/domain and shared feature definitions; no loft or boundary rediscovery occurs. Constant and varying scales share the outline selection and differ only in the per-outline law.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts All native pieces are transformed, not four extremes; malformed or unavailable original angle parameter2 is refused rather than replaced with zero. A requested range under a varying scale is refused rather than given an unproven bound; no finite difference is taken.
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes exact coordinate scaling, new native angle interpolation, the varying law's product rule and break knots, actual cap/domain and fixed feature ownership.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear coordinate-control passes and one native scalar preparation per changed outline use O(n) retained storage plus O(log n) scalar reads per knot.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Unit coordinate factors and uniform-scale angle/shoulder owners are borrowed exactly; a constant profile takes the constant path; the supplied feature list is shared with the emitted source.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned definition owns changed scalar controls and borrows immutable originals/features for its invocation lifetime without a global cache.
 */
export namespace AutoMovieHumanNativeSourceLaw {
  /**
   * Translate each complete section of a native top source in its own plane.
   * Supply local section displacements in millimetres and derivatives by
   * station in millimetres. The source needs touch offsets and zero
   * displacement at each closing pole. It retains its course and reliefs.
   */
  export function translate(
    original: IAutoMovieViewPart,
    displacement: AutoMovieHumanNativeScaleProfile.ICentre,
  ): IAutoMovieViewPart {
    return humanNativeSourceLawTranslate(original, displacement);
  }

  /** Build an actual native source under the requested directional scale. */
  export function create(
    original: IAutoMovieViewPart,
    axis: IAutoMovieViewAxis.IAxis,
    scale: AutoMovieVector2Tuple | AutoMovieHumanNativeScaleProfile.IScale,
    features: IAutoMovieLoftRelief[],
    centre?: AutoMovieHumanNativeScaleProfile.ICentre,
  ): IAutoMovieViewPart {
    return humanNativeSourceLawCreate(original, axis, scale, features, centre);
  }
}
