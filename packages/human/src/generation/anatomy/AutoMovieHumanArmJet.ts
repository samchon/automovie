import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanArmJetAdd } from "../../internal/arm/arm-jet/humanArmJetAdd";
import { humanArmJetApply } from "../../internal/arm/arm-jet/humanArmJetApply";
import { humanArmJetC } from "../../internal/arm/arm-jet/humanArmJetC";
import { humanArmJetClamp } from "../../internal/arm/arm-jet/humanArmJetClamp";
import { humanArmJetCmul } from "../../internal/arm/arm-jet/humanArmJetCmul";
import { humanArmJetCos } from "../../internal/arm/arm-jet/humanArmJetCos";
import { humanArmJetCross } from "../../internal/arm/arm-jet/humanArmJetCross";
import { humanArmJetDiv } from "../../internal/arm/arm-jet/humanArmJetDiv";
import { humanArmJetDot } from "../../internal/arm/arm-jet/humanArmJetDot";
import { humanArmJetFirst } from "../../internal/arm/arm-jet/humanArmJetFirst";
import { humanArmJetMul } from "../../internal/arm/arm-jet/humanArmJetMul";
import { humanArmJetScale } from "../../internal/arm/arm-jet/humanArmJetScale";
import { humanArmJetSecond } from "../../internal/arm/arm-jet/humanArmJetSecond";
import { humanArmJetSeed } from "../../internal/arm/arm-jet/humanArmJetSeed";
import { humanArmJetSin } from "../../internal/arm/arm-jet/humanArmJetSin";
import { humanArmJetSmooth } from "../../internal/arm/arm-jet/humanArmJetSmooth";
import { humanArmJetSqrt } from "../../internal/arm/arm-jet/humanArmJetSqrt";
import { humanArmJetSub } from "../../internal/arm/arm-jet/humanArmJetSub";
import { humanArmJetUnit } from "../../internal/arm/arm-jet/humanArmJetUnit";
import { humanArmJetVadd } from "../../internal/arm/arm-jet/humanArmJetVadd";
import { humanArmJetValue } from "../../internal/arm/arm-jet/humanArmJetValue";
import { humanArmJetVc } from "../../internal/arm/arm-jet/humanArmJetVc";
import { humanArmJetVmul } from "../../internal/arm/arm-jet/humanArmJetVmul";
import { humanArmJetVscale } from "../../internal/arm/arm-jet/humanArmJetVscale";
import { humanArmJetVsub } from "../../internal/arm/arm-jet/humanArmJetVsub";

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
    return humanArmJetC(x);
  }

  /** The parameter itself at `x`, scaled by `slope` (its derivative in the caller's parameter). */
  export function seed(x: number, slope: number | undefined = undefined): AutoMovieScalarJet2 {
    return humanArmJetSeed(x, slope);
  }

  /** Sum. */
  export function add(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanArmJetAdd(a, b);
  }

  /** Difference. */
  export function sub(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanArmJetSub(a, b);
  }

  /** A jet times a constant. */
  export function scale(
    a: AutoMovieScalarJet2,
    k: number,
  ): AutoMovieScalarJet2 {
    return humanArmJetScale(a, k);
  }

  /** Product: `(fg)'' = f''g + 2f'g' + fg''`. */
  export function mul(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanArmJetMul(a, b);
  }

  /** A smooth function of a jet, given the function's value and its first two derivatives at the jet's value: `[f, f1 a', f2 a'^2 + f1 a'']`. */
  export function apply(
    a: AutoMovieScalarJet2,
    f: number,
    f1: number,
    f2: number,
  ): AutoMovieScalarJet2 {
    return humanArmJetApply(a, f, f1, f2);
  }

  /** Quotient. */
  export function div(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return humanArmJetDiv(a, b);
  }

  /** Square root. */
  export function sqrt(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanArmJetSqrt(a);
  }

  /** Sine. */
  export function sin(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanArmJetSin(a);
  }

  /** Cosine. */
  export function cos(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanArmJetCos(a);
  }

  /** Smoothstep `t^2 (3 - 2t)` of a jet clamped to [0, 1] (constant outside). */
  export function smooth(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanArmJetSmooth(a);
  }

  /** A jet clamped to [0, 1] (constant outside). */
  export function clamp(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return humanArmJetClamp(a);
  }

  /** A constant vector. */
  export function vc(v: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Jet2 {
    return humanArmJetVc(v);
  }

  /** Vector sum. */
  export function vadd(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return humanArmJetVadd(a, b);
  }

  /** Vector difference. */
  export function vsub(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return humanArmJetVsub(a, b);
  }

  /** A vector jet times a scalar jet. */
  export function vmul(
    a: AutoMovieVector3Jet2,
    s: AutoMovieScalarJet2,
  ): AutoMovieVector3Jet2 {
    return humanArmJetVmul(a, s);
  }

  /** A constant vector times a scalar jet. */
  export function cmul(
    a: Readonly<AutoMovieVector3Tuple>,
    s: AutoMovieScalarJet2,
  ): AutoMovieVector3Jet2 {
    return humanArmJetCmul(a, s);
  }

  /** A vector jet times a constant. */
  export function vscale(
    a: AutoMovieVector3Jet2,
    k: number,
  ): AutoMovieVector3Jet2 {
    return humanArmJetVscale(a, k);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieScalarJet2 {
    return humanArmJetDot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return humanArmJetCross(a, b);
  }

  /** The unit vector. */
  export function unit(a: AutoMovieVector3Jet2): AutoMovieVector3Jet2 {
    return humanArmJetUnit(a);
  }

  /** The values of a vector jet. */
  export function value(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return humanArmJetValue(a);
  }

  /** The first derivatives of a vector jet. */
  export function first(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return humanArmJetFirst(a);
  }

  /** The second derivatives of a vector jet. */
  export function second(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return humanArmJetSecond(a);
  }
}
