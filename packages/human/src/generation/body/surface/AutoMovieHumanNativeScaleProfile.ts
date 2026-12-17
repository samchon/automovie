import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanNativeScaleProfileCentre } from "../../../internal/shape-curves/native-scale-profile/humanNativeScaleProfileCentre";
import { humanNativeScaleProfileConstant } from "../../../internal/shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeScaleProfileCreate } from "../../../internal/shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileHandoff } from "../../../internal/shape-curves/native-scale-profile/humanNativeScaleProfileHandoff";
import { humanNativeScaleProfileOf } from "../../../internal/shape-curves/native-scale-profile/humanNativeScaleProfileOf";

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
 */
export namespace AutoMovieHumanNativeScaleProfile {
  /**
   * A directional scale and its first two station derivatives.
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
   */
  export function create(
    anchors: readonly (readonly [number, AutoMovieVector2Tuple])[],
  ): IScale {
    return humanNativeScaleProfileCreate(anchors);
  }

  /**
   * One ratio at every station.
   *
   * @param value Positive depth and breadth ratios.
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
   */
  export function of(
    scale: (station: number) => AutoMovieVector2Tuple,
  ): IScale | null {
    return humanNativeScaleProfileOf(scale);
  }
}
