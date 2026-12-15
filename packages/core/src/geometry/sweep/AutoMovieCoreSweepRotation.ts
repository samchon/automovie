import type { IAutoMovieSweepRotation } from "@automovie/interface";

import { conjugateQuaternionRow } from "../../internal/quaternion-rows/conjugateQuaternionRow";
import { multiplyQuaternionRows } from "../../internal/quaternion-rows/multiplyQuaternionRows";
import { normalizeQuaternionRow } from "../../internal/quaternion-rows/normalizeQuaternionRow";
import { quaternionRowFromBasis } from "../../internal/quaternion-rows/quaternionRowFromBasis";
import { rotateVectorByQuaternionRow } from "../../internal/quaternion-rows/rotateVectorByQuaternionRow";
import { slerpQuaternionRows } from "../../internal/quaternion-rows/slerpQuaternionRows";

/**
 * Quaternion operations on caller-owned arrays, `[x, y, z, w]` at an offset,
 * for sweeps posed every frame without allocating.
 *
 * Each operation reads its inputs fully before writing, so an output may share
 * storage with an input. They follow `Quaternion`'s conventions: the Hamilton
 * product `a b` applies `b` first, a basis maps `+X`, `+Y`, `+Z` to its three
 * columns, and slerp takes the shorter arc and switches to normalized linear
 * interpolation above the shared near-parallel threshold.
 */
export namespace AutoMovieCoreSweepRotation {
  /** Write the product `a b`. */
  export function multiply(
    a: ArrayLike<number>,
    ai: number,
    b: ArrayLike<number>,
    bi: number,
    out: IAutoMovieSweepRotation.IMultiplyOut,
    oi: number,
  ): void {
    return multiplyQuaternionRows(a, ai, b, bi, out, oi);
  }

  /**
   * Scale a quaternion to unit length in place; a zero quaternion becomes the
   * identity.
   */
  export function normalize(
    q: IAutoMovieSweepRotation.INormalizeQ,
    i: number,
  ): void {
    return normalizeQuaternionRow(q, i);
  }

  /** Write the inverse of a unit quaternion, its conjugate. */
  export function conjugate(
    q: ArrayLike<number>,
    i: number,
    out: IAutoMovieSweepRotation.IConjugateOut,
    oi: number,
  ): void {
    return conjugateQuaternionRow(q, i, out, oi);
  }

  /**
   * Write the unit quaternion of the rotation taking `+X`, `+Y`, `+Z` to three
   * finite, right-handed orthonormal columns stored at `xi`, `yi` and `zi`. The
   * caller admits the basis and supplies valid array offsets. The output
   * receives `[x, y, z, w]` at `oi` and may overlap the input columns.
   */
  export function fromBasis(
    m: ArrayLike<number>,
    xi: number,
    yi: number,
    zi: number,
    out: IAutoMovieSweepRotation.IFromBasisOut,
    oi: number,
  ): void {
    return quaternionRowFromBasis(m, xi, yi, zi, out, oi);
  }

  /** Write a vector rotated by a unit quaternion. */
  export function rotate(
    q: ArrayLike<number>,
    qi: number,
    v: ArrayLike<number>,
    vi: number,
    out: IAutoMovieSweepRotation.IRotateOut,
    oi: number,
  ): void {
    return rotateVectorByQuaternionRow(q, qi, v, vi, out, oi);
  }

  /**
   * Write the spherical interpolation from `a` to `b` at `t`, along the shorter
   * arc.
   */
  export function slerp(
    a: ArrayLike<number>,
    ai: number,
    b: ArrayLike<number>,
    bi: number,
    t: number,
    out: IAutoMovieSweepRotation.ISlerpOut,
    oi: number,
  ): void {
    return slerpQuaternionRows(a, ai, b, bi, t, out, oi);
  }
}
