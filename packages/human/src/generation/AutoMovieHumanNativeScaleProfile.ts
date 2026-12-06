import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanNativeScaleProfileCentre } from "../internal/shape-curves/native-scale-profile/humanNativeScaleProfileCentre";
import { humanNativeScaleProfileConstant } from "../internal/shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeScaleProfileCreate } from "../internal/shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileHandoff } from "../internal/shape-curves/native-scale-profile/humanNativeScaleProfileHandoff";
import { humanNativeScaleProfileOf } from "../internal/shape-curves/native-scale-profile/humanNativeScaleProfileOf";

/**
 * A directional tissue scale along a family's path, as a function of material station with its own 2-jet.
 *
 * A native source applies its scale to the source function, a(s)·f(s) with the product-rule jets, so it needs the scale's value and its
 * first and second station derivatives at every station it reads, not only the scale's values at the family's knots. Sampling a station-
 * varying scale at the knots alone leaves the wall between two knots up to 1.3 mm off the law (f1's trunk under the allsite95 calipers,
 * between the 446 and 496 mm knots), and a site junction that writes the exact value then makes a ridge one station gap long.
 *
 * The law between two sites is the endpoint-flat quintic 10t^3 - 15t^4 + 6t^5 already used by the native calibration: its first and
 * second derivatives vanish at both sites, so the scale is C2 everywhere and is held at the first and last site's value outside them. Its
 * value reproduces the calibration's arithmetic term for term, so a caller that passes it where a plain profile stood reads the same numbers.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the station-function premise, the quintic law, its C2 joins, the held ends and the defect a knot-sampled scale makes.
 * @evidence contracts/development/design.md#principled-representation One callable carries value, analytic 2-jet, the stations where its third derivative may jump and its constant value when it has one.
 * @evidence contracts/development/design.md#minimal-and-owned-surface Profile, constant and handoff cover the wall, hand, arm and leg scales; `of` recovers the carried jet from a plain scale parameter; `ICentre` and `centre` carry the line a consumer chooses for the scale to hold still.
 * @evidence contracts/development/design.md#prohibited-design-shortcuts No finite difference and no sampled table: every derivative is the closed form of the quintic and of the product rule.
 */
export namespace AutoMovieHumanNativeScaleProfile {
  /**
   * A directional scale and its first two station derivatives.
   *
   * @evidence contracts/development/design.md#principled-representation Value and both derivatives are kept per direction, depth (u) first and breadth (v) second.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Exactly the three orders a product-rule 2-jet consumes.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts No optional member; a held end reports explicit zero derivatives.
   * @evidence contracts/development/common.md#meaningful-documentation Members state their units.
   */
  export interface IJet {
    /** Depth and breadth ratios, dimensionless and positive. */
    value: AutoMovieVector2Tuple;

    /** First station derivatives of both ratios, per mm. */
    first: AutoMovieVector2Tuple;

    /** Second station derivatives of both ratios, per mm squared. */
    second: AutoMovieVector2Tuple;
  }

  /**
   * A scale that is called like a plain `(station) => [a, b]` and also carries its jet.
   *
   * @evidence contracts/development/design.md#principled-representation The call signature keeps every existing `scale` consumer; the members add the jet, the law's break stations and its constant value.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Breaks let a source hold a knot where the quintic's third derivative jumps; constant lets a uniform scale keep its exact existing path.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts Constant is null unless every station reads the same value by construction, never by sampling.
   * @evidence contracts/development/common.md#meaningful-documentation Members state their station units and meaning.
   */
  export interface IScale {
    /** Depth and breadth ratios at a material station, mm. */
    (station: number): AutoMovieVector2Tuple;

    /** The ratios and their first two station derivatives at a material station, mm. */
    jet: (station: number) => IJet;

    /** Increasing material stations, mm, where the law changes piece; its value and first two derivatives are continuous there. */
    breaks: readonly number[];

    /** The ratio every station reads, when the law is constant by construction; otherwise null. */
    constant: AutoMovieVector2Tuple | null;
  }

  /**
   * The endpoint-flat quintic between anchored sites, held at the first and last site's value outside them.
   *
   * @param anchors Material stations in mm, strictly increasing, each with its positive depth and breadth ratio.
   *
   * @evidence contracts/development/implementation.md#principled-implementation h(t) = t^3(10 - 15t + 6t^2), h' = 30t^2(1 - t)^2 / L and h'' = 60t(1 - t)(1 - 2t) / L^2 with t the share of the span L; both derivatives vanish at each site.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One span search serves value and jet; the value expression is the calibration profile's, term for term.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses empty or unordered anchors and nonpositive ratios instead of sorting or clamping them.
   * @evidence contracts/development/common.md#meaningful-documentation States the law, its units and its held ends.
   * @evidence contracts/development/implementation.md#efficient-algorithms O(n) admission once; each read is a linear scan of the few anchors with constant arithmetic.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The anchors are copied once and shared by value and jet.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains only its copied anchors for the caller's lifetime.
   */
  export function create(anchors: readonly (readonly [number, AutoMovieVector2Tuple])[]): IScale {
    return humanNativeScaleProfileCreate(anchors);
  }

  /**
   * One ratio at every station.
   *
   * @param value Positive depth and breadth ratios.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A constant has zero derivatives everywhere and no break.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Returns the same callable shape as a profile, so a handoff composes either.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses a nonpositive ratio.
   * @evidence contracts/development/common.md#meaningful-documentation States the zero jet and the empty break list.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work per read.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A constant shares no preparation.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains one copied pair.
   */
  export function constant(value: AutoMovieVector2Tuple): IScale {
    return humanNativeScaleProfileConstant(value);
  }

  /**
   * Hand one scale over to another between two stations with the endpoint-flat quintic weight, as a root hands its constant root ratio
   * over to its limb's own profile between its rail and its release.
   *
   * @param before The scale held up to `start`.
   * @param after The scale reached at `end` and held past it.
   * @param start Material station, mm, where the handoff begins.
   * @param end Material station, mm, past `start`, where it ends.
   *
   * @evidence contracts/development/implementation.md#principled-implementation s = B + w(A - B) with w the quintic weight; the jet is the product rule B' + w'(A - B) + w(A' - B') and B'' + w''(A - B) + 2w'(A' - B') + w(A'' - B''). The weight's flat ends keep the result C2.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure The value expression is the native root handoff's, term for term, so the composed scale reads the same numbers as the closure it replaces.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses an empty handoff interval.
   * @evidence contracts/development/common.md#meaningful-documentation States the weight, the product rule and the union of breaks.
   * @evidence contracts/development/implementation.md#efficient-algorithms Two scale reads and constant arithmetic per station.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Borrows both scales without copying them.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains both borrowed scales and one sorted break list.
   */
  export function handoff(
    before: IScale,
    after: IScale,
    start: number,
    end: number,
  ): IScale {
    return humanNativeScaleProfileHandoff(before, after, start, end);
  }

  /**
   * A scaling centre line: where the tissue scale's fixed point stands in each section's chart, as a station function with its 2-jet.
   *
   * A native source scales each chart coordinate about this point, c(s) + a(s)·(f(s) - c(s)), so the line itself stays where it is. The
   * consumer chooses the line (a skeletal datum, the path itself); this type only carries it.
   *
   * @evidence contracts/development/design.md#principled-representation The same value, first and second derivative record as a scale's jet, here in mm, mm per mm and mm per mm squared along chart u (first) and v (second).
   * @evidence contracts/development/design.md#minimal-and-owned-surface The jet feeds the product rule; the breaks let a source hold a knot where the line's third derivative jumps.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts No sampled table and no default line: an absent centre is the path, which the consumers express by passing none.
   * @evidence contracts/development/common.md#meaningful-documentation Members state their units and the continuity the breaks promise.
   */
  export interface ICentre {
    /** The centre's chart coordinates [u, v], mm from the path point, and their first two station derivatives. */
    jet: (station: number) => IJet;

    /** Increasing material stations, mm, where the line changes piece; its value and first two derivatives are continuous there. */
    breaks: readonly number[];
  }

  /**
   * The natural cubic through a centre line's knot samples, continued past its first and last knot along its end tangent.
   *
   * @param knots Material stations in mm, strictly increasing, at least two.
   * @param u The centre's chart u at each knot, mm.
   * @param v The centre's chart v at each knot, mm.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The natural cubic spline is twice continuously differentiable with zero second derivative at both ends, so its tangent continuation keeps the line C2 over a cap; value and both derivatives are the spline's own polynomial reads.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Two engine splines and one read per direction; the knots are the breaks.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses unordered or mismatched samples; no finite difference and no clamped end.
   * @evidence contracts/development/common.md#meaningful-documentation States the interpolant, its continuity and its continuation.
   * @evidence contracts/development/implementation.md#efficient-algorithms One O(n) tridiagonal preparation per direction and an O(log n) read per station.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Both splines are prepared once and shared by every read; the engine's natural spline is reused, not rewritten.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains two knot-sized splines for the caller's lifetime.
   */
  export function centre(
    knots: readonly number[],
    u: readonly number[],
    v: readonly number[],
  ): ICentre {
    return humanNativeScaleProfileCentre(knots, u, v);
  }

  /**
   * The carried jet of a scale parameter, or null for a plain function that carries none.
   *
   * @param scale Any `(station) => [a, b]` scale.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A scale built here carries `jet`, `breaks` and `constant`; any other function has no analytic derivative to read.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One guard lets a consumer keep its plain `scale` parameter type.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Never differentiates a plain function numerically; it reports the jet absent.
   * @evidence contracts/development/common.md#meaningful-documentation States the null meaning.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant member checks.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure guard schedules no work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing.
   */
  export function of(scale: (station: number) => AutoMovieVector2Tuple): IScale | null {
    return humanNativeScaleProfileOf(scale);
  }
}
