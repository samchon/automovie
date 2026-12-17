import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanJetAdd } from "../../internal/jet/humanJetAdd";
import { humanJetApply } from "../../internal/jet/humanJetApply";
import { humanJetC } from "../../internal/jet/humanJetC";
import { humanJetClamp } from "../../internal/jet/humanJetClamp";
import { humanJetCmul } from "../../internal/jet/humanJetCmul";
import { humanJetCos } from "../../internal/jet/humanJetCos";
import { humanJetCross } from "../../internal/jet/humanJetCross";
import { humanJetDiv } from "../../internal/jet/humanJetDiv";
import { humanJetDot } from "../../internal/jet/humanJetDot";
import { humanJetFirst } from "../../internal/jet/humanJetFirst";
import { humanJetMul } from "../../internal/jet/humanJetMul";
import { humanJetScale } from "../../internal/jet/humanJetScale";
import { humanJetSecond } from "../../internal/jet/humanJetSecond";
import { humanJetSeed } from "../../internal/jet/humanJetSeed";
import { humanJetSin } from "../../internal/jet/humanJetSin";
import { humanJetSmooth } from "../../internal/jet/humanJetSmooth";
import { humanJetSqrt } from "../../internal/jet/humanJetSqrt";
import { humanJetSub } from "../../internal/jet/humanJetSub";
import { humanJetUnit } from "../../internal/jet/humanJetUnit";
import { humanJetVadd } from "../../internal/jet/humanJetVadd";
import { humanJetValue } from "../../internal/jet/humanJetValue";
import { humanJetVc } from "../../internal/jet/humanJetVc";
import { humanJetVmul } from "../../internal/jet/humanJetVmul";
import { humanJetVscale } from "../../internal/jet/humanJetVscale";
import { humanJetVsub } from "../../internal/jet/humanJetVsub";

/**
 * Second-order forward-mode jets for the arm's posed path: a scalar jet is a
 * value with its first and
 * second derivatives in one parameter, `[f, f', f'']`, and every operation
 * applies the exact chain and product rules (Leibniz to second order), so a
 * law written once on jets yields its value and its analytic derivatives
 * together, with rounding error only (Griewank and Walther 2008, Evaluating
 * Derivatives, ch. 13, univariate Taylor propagation). A vector jet is three
 * scalar jets.
 */
export namespace AutoMovieHumanArmJet {
  /** A constant. */
  export function c(x: number): AutoMovieScalarJet2 {
    return humanJetC(x);
  }

  /** The parameter itself at `x`, scaled by `slope` (its derivative in the caller's parameter). */
  export function seed(
    x: number,
    slope: number | undefined = undefined,
  ): AutoMovieScalarJet2 {
    return humanJetSeed(x, slope);
  }

  /** Sum. */
  export function add(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanJetAdd(a, b);
  }

  /** Difference. */
  export function sub(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanJetSub(a, b);
  }

  /** A jet times a constant. */
  export function scale(
    a: AutoMovieScalarJet2,
    k: number,
  ): AutoMovieScalarJet2 {
    return humanJetScale(a, k);
  }

  /** Product: `(fg)'' = f''g + 2f'g' + fg''`. */
  export function mul(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanJetMul(a, b);
  }

  /** A smooth function of a jet, given the function's value and its first two derivatives at the jet's value: `[f, f1 a', f2 a'^2 + f1 a'']`. */
  export function apply(
    a: AutoMovieScalarJet2,
    f: number,
    f1: number,
    f2: number,
  ): AutoMovieScalarJet2 {
    return humanJetApply(a, f, f1, f2);
  }

  /** Quotient. */
  export function div(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanJetDiv(a, b);
  }

  /** Square root. */
  export function sqrt(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanJetSqrt(a);
  }

  /** Sine. */
  export function sin(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanJetSin(a);
  }

  /** Cosine. */
  export function cos(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanJetCos(a);
  }

  /** Smoothstep `t^2 (3 - 2t)` of a jet clamped to [0, 1] (constant outside). */
  export function smooth(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanJetSmooth(a);
  }

  /** A jet clamped to [0, 1] (constant outside). */
  export function clamp(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanJetClamp(a);
  }

  /** A constant vector. */
  export function vc(v: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Jet2 {
    return humanJetVc(v);
  }

  /** Vector sum. */
  export function vadd(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return humanJetVadd(a, b);
  }

  /** Vector difference. */
  export function vsub(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return humanJetVsub(a, b);
  }

  /** A vector jet times a scalar jet. */
  export function vmul(
    a: AutoMovieVector3Jet2,
    s: AutoMovieScalarJet2,
  ): AutoMovieVector3Jet2 {
    return humanJetVmul(a, s);
  }

  /** A constant vector times a scalar jet. */
  export function cmul(
    a: Readonly<AutoMovieVector3Tuple>,
    s: AutoMovieScalarJet2,
  ): AutoMovieVector3Jet2 {
    return humanJetCmul(a, s);
  }

  /** A vector jet times a constant. */
  export function vscale(
    a: AutoMovieVector3Jet2,
    k: number,
  ): AutoMovieVector3Jet2 {
    return humanJetVscale(a, k);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieScalarJet2 {
    return humanJetDot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return humanJetCross(a, b);
  }

  /** The unit vector. */
  export function unit(a: AutoMovieVector3Jet2): AutoMovieVector3Jet2 {
    return humanJetUnit(a);
  }

  /** The values of a vector jet. */
  export function value(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return humanJetValue(a);
  }

  /** The first derivatives of a vector jet. */
  export function first(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return humanJetFirst(a);
  }

  /** The second derivatives of a vector jet. */
  export function second(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return humanJetSecond(a);
  }
}
