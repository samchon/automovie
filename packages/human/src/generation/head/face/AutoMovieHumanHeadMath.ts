import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadJet,
  IAutoMovieHumanHeadMath,
} from "@automovie/interface";

import { humanHeadMathBell } from "../../../internal/head/head-math/humanHeadMathBell";
import { humanHeadMathBell2 } from "../../../internal/head/head-math/humanHeadMathBell2";
import { humanHeadMathBell4 } from "../../../internal/head/head-math/humanHeadMathBell4";
import { humanHeadMathCentroid } from "../../../internal/head/head-math/humanHeadMathCentroid";
import { humanHeadMathCrownShare } from "../../../internal/head/head-math/humanHeadMathCrownShare";
import { humanHeadMathFlat } from "../../../internal/head/head-math/humanHeadMathFlat";
import { humanHeadMathJoined } from "../../../internal/head/head-math/humanHeadMathJoined";
import { humanHeadMathLame } from "../../../internal/head/head-math/humanHeadMathLame";
import { humanHeadMathLifted } from "../../../internal/head/head-math/humanHeadMathLifted";
import { humanHeadMathMean } from "../../../internal/head/head-math/humanHeadMathMean";
import { humanHeadMathMix } from "../../../internal/head/head-math/humanHeadMathMix";
import { humanHeadMathOutermost } from "../../../internal/head/head-math/humanHeadMathOutermost";
import { humanHeadMathRounded } from "../../../internal/head/head-math/humanHeadMathRounded";
import { humanHeadMathSoftMax } from "../../../internal/head/head-math/humanHeadMathSoftMax";
import { humanHeadMathSoftMin } from "../../../internal/head/head-math/humanHeadMathSoftMin";
import { humanHeadMathUniform } from "../../../internal/head/head-math/humanHeadMathUniform";

/**
 * Shared mathematics of the head's pieces: the bells, the quintic smoothstep
 * and the cubic smooth maximum and minimum whose blends are C2, the Lame gauge
 * of a super-ellipse, the quintic hand-over between two owners' jets, and the
 * ray march that finds a convex body's outline. Every function is pure and
 * works in calibration millimetres unless it says otherwise.
 */
export namespace AutoMovieHumanHeadMath {
  /**
   * Share of a vault measure at a height: an ellipse over its centre's height,
   * continued under it by the parabola of the same curvature, so the share is C2
   * there, and held at a floor.
   */
  export function crownShare(
    y: number,
    centre: number,
    top: number,
    floor: number | undefined = undefined,
  ): number {
    return humanHeadMathCrownShare(y, centre, top, floor);
  }

  /**
   * Outermost root of `h(r) = 1` along a ray, for `h` the convex gauge of a
   * convex body: one bisection when the ray starts inside, else from the body's
   * nearest approach; nothing when the ray misses it.
   */
  export function outermost(
    h: IAutoMovieHumanHeadMath.OutermostH,
    reach: number,
  ): number {
    return humanHeadMathOutermost(h, reach);
  }

  /** A jet standing still: a landmark where its contour is level. */
  export function flat(value: number): IAutoMovieHumanHeadJet {
    return humanHeadMathFlat(value);
  }

  /**
   * A contour piece between two landmarks' heights `a` and `b`, joined to its
   * neighbours with the jets their owners give: the quintic Hermite span, C2 at
   * both ends, held at the ends' values beyond them.
   */
  export function joined(
    lo: IAutoMovieHumanHeadJet,
    hi: IAutoMovieHumanHeadJet,
    a: number,
    b: number,
    y: number,
  ): number {
    return humanHeadMathJoined(lo, hi, a, b, y);
  }

  /**
   * Cubic smooth maximum over an absolute width: C2, since its correction
   * `w h^3 / 6` meets the plain maximum with zero slope and curvature where the
   * two differ by the width. The quadratic one is only C1, a line in the skin
   * at both edges of its blend.
   */
  export function softMax(a: number, b: number, width: number): number {
    return humanHeadMathSoftMax(a, b, width);
  }

  /** Lame field of a unit super-ellipse. */
  export function lame(a: number, b: number, n: number): number {
    return humanHeadMathLame(a, b, n);
  }

  /** A flat-topped bell of unit height. */
  export function bell4(x: number): number {
    return humanHeadMathBell4(x);
  }

  /** A bell of unit height. */
  export function bell(x: number): number {
    return humanHeadMathBell(x);
  }

  /** A two-dimensional bell of unit height. */
  export function bell2(x: number, y: number): number {
    return humanHeadMathBell2(x, y);
  }

  /**
   * Signed distance of the intersection of two regions given by signed
   * distances, its edge rounded at a radius: exact for two planes.
   */
  export function rounded(a: number, b: number, r: number): number {
    return humanHeadMathRounded(a, b, r);
  }

  /** Cubic smooth minimum over an absolute width, C2 as {@link softMax}. */
  export function softMin(a: number, b: number, width: number): number {
    return humanHeadMathSoftMin(a, b, width);
  }

  /** Mean of a list. */
  export function mean(v: readonly number[]): number {
    return humanHeadMathMean(v);
  }

  /** Distance. */
  export function dist(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieGeometrySolidVector.distance(a, b);
  }

  /** Between two points. */
  export function mix(
    a: IAutoMovieHumanHeadMath.P2,
    b: IAutoMovieHumanHeadMath.P2,
    f: number,
  ): IAutoMovieHumanHeadMath.P2 {
    return humanHeadMathMix(a, b, f);
  }

  /** Mean of a loop's points. */
  export function centroid(
    loop: readonly IAutoMovieHumanHeadMath.P2[],
  ): IAutoMovieHumanHeadMath.P2 {
    return humanHeadMathCentroid(loop);
  }

  /** Difference. */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.sub(a, b);
  }

  /**
   * Stations from `a` to `b`, `n` of them at uniform spacing, both ends
   * included: the layers of a span whose pitch is the same everywhere.
   *
   * @param a First station, millimetres.
   * @param b Last station, millimetres.
   * @param n Number of stations, at least 2.
   * @returns The stations, `a` first.
   */
  export function uniform(a: number, b: number, n: number): number[] {
    return humanHeadMathUniform(a, b, n);
  }

  /** A section point on a side at a height. */
  export function lifted(
    p: IAutoMovieHumanHeadMath.P2,
    y: number,
    sign: 1 | -1,
  ): AutoMovieVector3Tuple {
    return humanHeadMathLifted(p, y, sign);
  }
}
