import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { restrictBernsteinScalar } from "../../internal/bernstein-polynomials/restrictBernsteinScalar";
import { restrictBernsteinVector } from "../../internal/bernstein-polynomials/restrictBernsteinVector";
import { splitBernsteinScalar } from "../../internal/bernstein-polynomials/splitBernsteinScalar";
import { splitBernsteinVector } from "../../internal/bernstein-polynomials/splitBernsteinVector";
import { thirdBernsteinScalar } from "../../internal/bernstein-polynomials/thirdBernsteinScalar";
import { thirdBernsteinVector } from "../../internal/bernstein-polynomials/thirdBernsteinVector";

/**
 * Exact De Casteljau subdivision of Bernstein coefficient arrays: splitting at
 * one parameter, restricting to an ordered subinterval and partitioning into
 * three consecutive parameter thirds, for vector and scalar polynomials.
 *
 * Every operation preserves the algebraic polynomial on each child domain
 * before floating-point rounding; none samples, fits or reduces degree. Callers
 * own parameter-domain admission beyond the stated ordered-interval check.
 */
export namespace AutoMovieGeometryBernsteinSubdivision64 {
  /**
   * Split a nonempty vector polynomial, preserving exact endpoint restrictions
   * at t=0 and t=1.
   */
  export function split(
    c: readonly AutoMovieVector3Tuple[],
    t: number,
  ): [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] {
    return splitBernsteinVector(c, t);
  }
  /** Split a scalar polynomial using the same De Casteljau restriction. */
  export function splitS(
    c: readonly number[],
    t: number,
  ): [number[], number[]] {
    return splitBernsteinScalar(c, t);
  }
  /**
   * Return the exact algebraic restriction to ordered local endpoints inside
   * [0,1].
   */
  export function restrict(
    c: readonly AutoMovieVector3Tuple[],
    a: number,
    b: number,
  ): AutoMovieBernsteinPolynomial64 {
    return restrictBernsteinVector(c, a, b);
  }
  /**
   * Restrict scalar coefficients while preserving their original chart
   * authority.
   */
  export function restrictS(
    c: readonly number[],
    a: number,
    b: number,
  ): number[] {
    return restrictBernsteinScalar(c, a, b);
  }
  /** Partition one vector path into three exact consecutive restrictions. */
  export function thirds(
    c: readonly AutoMovieVector3Tuple[],
  ): AutoMovieBernsteinPolynomial64[] {
    return thirdBernsteinVector(c);
  }
  /** Partition one scalar path into three exact consecutive restrictions. */
  export function thirdsS(c: readonly number[]): number[][] {
    return thirdBernsteinScalar(c);
  }
}
