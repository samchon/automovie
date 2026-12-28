import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieVisualApproximationPolicy,
} from "@automovie/interface";

import { atan2Binary64 } from "../../internal/binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../../internal/binary64/binary64Operations/hypotBinary64";
import { RAD2DEG } from "../../internal/rotation/quaternion/RAD2DEG";

/**
 * Shared visual-approximation policy and deterministic error evaluators.
 *
 * Every check enforces inclusive final-output bounds from {@link POLICY}
 * (`<= 0.5 deg` shortest rotation, `<= 0.5%` local-space position and size).
 * Zero references never fall back to an arbitrary unit or world-origin distance;
 * callers must supply a positive characteristic extent when the reference is exact zero.
 * Optional limit overrides may only tighten, never relax, the canonical policy bounds.
 */
export namespace AutoMovieGeometryTolerance {
  /** Canonical frozen visual-approximation policy shared across runtime packages. */
  export const POLICY: IAutoMovieVisualApproximationPolicy = Object.freeze({
    maxRotationDegrees: 0.5,
    maxRelativePosition: 0.005,
    maxRelativeSize: 0.005,
  });

  /**
   * Shortest orientation difference between two quaternions, in degrees.
   *
   * Uses the half-angle chord `2 * atan2(|u - s*v|, |u + s*v|)` so equal and
   * antipodal (including non-axis and scaled) quaternions evaluate to exact `0`
   * without `acos(1 - eps)` loss. Returns `NaN` when either quaternion cannot be normalized.
   */
  export function rotationErrorDegrees(
    actual: IAutoMovieQuaternion,
    expected: IAutoMovieQuaternion,
  ): number {
    const aScale: number = Math.max(
      Math.abs(actual.x),
      Math.abs(actual.y),
      Math.abs(actual.z),
      Math.abs(actual.w),
    );
    const eScale: number = Math.max(
      Math.abs(expected.x),
      Math.abs(expected.y),
      Math.abs(expected.z),
      Math.abs(expected.w),
    );
    if (!(aScale > 0 && aScale < Infinity && eScale > 0 && eScale < Infinity))
      return NaN;
    const ax: number = actual.x / aScale;
    const ay: number = actual.y / aScale;
    const az: number = actual.z / aScale;
    const aw: number = actual.w / aScale;
    const ex: number = expected.x / eScale;
    const ey: number = expected.y / eScale;
    const ez: number = expected.z / eScale;
    const ew: number = expected.w / eScale;
    const aNorm: number = Math.sqrt(ax * ax + ay * ay + az * az + aw * aw);
    const eNorm: number = Math.sqrt(ex * ex + ey * ey + ez * ez + ew * ew);
    if (!(aNorm > 0 && eNorm > 0)) return NaN;
    const ux: number = ax / aNorm;
    const uy: number = ay / aNorm;
    const uz: number = az / aNorm;
    const uw: number = aw / aNorm;
    const vx: number = ex / eNorm;
    const vy: number = ey / eNorm;
    const vz: number = ez / eNorm;
    const vw: number = ew / eNorm;
    const s: number = ux * vx + uy * vy + uz * vz + uw * vw < 0 ? -1 : 1;
    const dx: number = ux - s * vx;
    const dy: number = uy - s * vy;
    const dz: number = uz - s * vz;
    const dw: number = uw - s * vw;
    const sx: number = ux + s * vx;
    const sy: number = uy + s * vy;
    const sz: number = uz + s * vz;
    const sw: number = uw + s * vw;
    const diff: number = Math.sqrt(dx * dx + dy * dy + dz * dz + dw * dw);
    const sum: number = Math.sqrt(sx * sx + sy * sy + sz * sz + sw * sw);
    if (diff === 0) return 0;
    return 4 * atan2Binary64(diff, sum) * RAD2DEG;
  }

  /**
   * Whether the shortest orientation difference between `actual` and `expected`
   * lies within `maxDegrees` inclusive (default `POLICY.maxRotationDegrees = 0.5`).
   * Overrides greater than `POLICY.maxRotationDegrees` are rejected (`false`).
   */
  export function withinRotation(
    actual: IAutoMovieQuaternion,
    expected: IAutoMovieQuaternion,
    maxDegrees: number = POLICY.maxRotationDegrees,
  ): boolean {
    if (!(maxDegrees >= 0 && maxDegrees <= POLICY.maxRotationDegrees))
      return false;
    return rotationErrorDegrees(actual, expected) <= maxDegrees;
  }

  /** Euclidean local-space positional displacement between two points. */
  export function positionError(
    actual: IAutoMovieVector3,
    expected: IAutoMovieVector3,
  ): number {
    return hypotBinary64(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    );
  }

  /**
   * Inclusive absolute positional bound for a local reference extent.
   *
   * Uses `characteristicExtent` only when `referenceExtent === 0`; returns `NaN`
   * for negative, non-finite, or `NaN` references, missing/non-positive fallback,
   * or `maxRelative` exceeding `POLICY.maxRelativePosition`.
   */
  export function positionTolerance(
    referenceExtent: number,
    characteristicExtent?: number,
    maxRelative: number = POLICY.maxRelativePosition,
  ): number {
    if (!(maxRelative >= 0 && maxRelative <= POLICY.maxRelativePosition))
      return NaN;
    if (!(referenceExtent >= 0 && referenceExtent < Infinity)) return NaN;
    const scale: number | undefined =
      referenceExtent === 0 ? characteristicExtent : referenceExtent;
    if (scale === undefined || !(scale > 0 && scale < Infinity)) return NaN;
    return maxRelative * scale;
  }

  /**
   * Whether the local-space displacement between `actual` and `expected` lies
   * within `maxRelative` (default `0.005`, never above canonical policy) of
   * `referenceExtent` (or positive `characteristicExtent` only when `referenceExtent === 0`),
   * inclusive.
   */
  export function withinPosition(
    actual: IAutoMovieVector3,
    expected: IAutoMovieVector3,
    referenceExtent: number,
    characteristicExtent?: number,
    maxRelative: number = POLICY.maxRelativePosition,
  ): boolean {
    const limit: number = positionTolerance(
      referenceExtent,
      characteristicExtent,
      maxRelative,
    );
    if (!(limit >= 0)) return false;
    return positionError(actual, expected) <= limit;
  }

  /**
   * Inclusive absolute size bound for a reference magnitude.
   *
   * Uses `characteristicExtent` only when `referenceSize === 0`; returns `NaN`
   * for non-finite or `NaN` references, missing/non-positive fallback, or
   * `maxRelative` exceeding `POLICY.maxRelativeSize`.
   */
  export function sizeTolerance(
    referenceSize: number,
    characteristicExtent?: number,
    maxRelative: number = POLICY.maxRelativeSize,
  ): number {
    if (!(maxRelative >= 0 && maxRelative <= POLICY.maxRelativeSize))
      return NaN;
    const magnitude: number = Math.abs(referenceSize);
    if (!(magnitude >= 0 && magnitude < Infinity)) return NaN;
    const scale: number | undefined =
      magnitude === 0 ? characteristicExtent : magnitude;
    if (scale === undefined || !(scale > 0 && scale < Infinity)) return NaN;
    return maxRelative * scale;
  }

  /**
   * Whether `|actualSize - expectedSize|` lies within `maxRelative` (default `0.005`,
   * never above canonical policy) of `|expectedSize|` (or positive `characteristicExtent`
   * only when `expectedSize === 0`), inclusive.
   */
  export function withinSize(
    actualSize: number,
    expectedSize: number,
    characteristicExtent?: number,
    maxRelative: number = POLICY.maxRelativeSize,
  ): boolean {
    const limit: number = sizeTolerance(
      expectedSize,
      characteristicExtent,
      maxRelative,
    );
    if (!(limit >= 0)) return false;
    return Math.abs(actualSize - expectedSize) <= limit;
  }
}
