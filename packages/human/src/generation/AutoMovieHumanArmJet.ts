import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import * as implementation from "../internal/arm/humanArmJet";

/**
 * Second-order forward-mode jets for the arm's posed path
 * (`AutoMovieHumanArmF1Pose`): a scalar jet is a value with its first and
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
    return implementation.c(x);
  }

  /** The parameter itself at `x`, scaled by `slope` (its derivative in the caller's parameter). */
  export function seed(x: number, slope: number | undefined = undefined): AutoMovieScalarJet2 {
    return implementation.seed(x, slope);
  }

  /** Sum. */
  export function add(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return implementation.add(a, b);
  }

  /** Difference. */
  export function sub(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return implementation.sub(a, b);
  }

  /** A jet times a constant. */
  export function scale(
    a: AutoMovieScalarJet2,
    k: number,
  ): AutoMovieScalarJet2 {
    return implementation.scale(a, k);
  }

  /** Product: `(fg)'' = f''g + 2f'g' + fg''`. */
  export function mul(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return implementation.mul(a, b);
  }

  /** A smooth function of a jet, given the function's value and its first two derivatives at the jet's value: `[f, f1 a', f2 a'^2 + f1 a'']`. */
  export function apply(
    a: AutoMovieScalarJet2,
    f: number,
    f1: number,
    f2: number,
  ): AutoMovieScalarJet2 {
    return implementation.apply(a, f, f1, f2);
  }

  /** Quotient. */
  export function div(
    a: AutoMovieScalarJet2,
    b: AutoMovieScalarJet2,
  ): AutoMovieScalarJet2 {
    return implementation.div(a, b);
  }

  /** Square root. */
  export function sqrt(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return implementation.sqrt(a);
  }

  /** Sine. */
  export function sin(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return implementation.sin(a);
  }

  /** Cosine. */
  export function cos(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return implementation.cos(a);
  }

  /** Smoothstep `t^2 (3 - 2t)` of a jet clamped to [0, 1] (constant outside). */
  export function smooth(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return implementation.smooth(a);
  }

  /** A jet clamped to [0, 1] (constant outside). */
  export function clamp(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
    return implementation.clamp(a);
  }

  /** A constant vector. */
  export function vc(v: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Jet2 {
    return implementation.vc(v);
  }

  /** Vector sum. */
  export function vadd(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return implementation.vadd(a, b);
  }

  /** Vector difference. */
  export function vsub(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return implementation.vsub(a, b);
  }

  /** A vector jet times a scalar jet. */
  export function vmul(
    a: AutoMovieVector3Jet2,
    s: AutoMovieScalarJet2,
  ): AutoMovieVector3Jet2 {
    return implementation.vmul(a, s);
  }

  /** A constant vector times a scalar jet. */
  export function cmul(
    a: Readonly<AutoMovieVector3Tuple>,
    s: AutoMovieScalarJet2,
  ): AutoMovieVector3Jet2 {
    return implementation.cmul(a, s);
  }

  /** A vector jet times a constant. */
  export function vscale(
    a: AutoMovieVector3Jet2,
    k: number,
  ): AutoMovieVector3Jet2 {
    return implementation.vscale(a, k);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieScalarJet2 {
    return implementation.dot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Jet2,
    b: AutoMovieVector3Jet2,
  ): AutoMovieVector3Jet2 {
    return implementation.cross(a, b);
  }

  /** The unit vector. */
  export function unit(a: AutoMovieVector3Jet2): AutoMovieVector3Jet2 {
    return implementation.unit(a);
  }

  /** The values of a vector jet. */
  export function value(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return implementation.value(a);
  }

  /** The first derivatives of a vector jet. */
  export function first(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return implementation.first(a);
  }

  /** The second derivatives of a vector jet. */
  export function second(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
    return implementation.second(a);
  }
}
