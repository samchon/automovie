import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieVisualApproximationPolicy,
} from "@automovie/interface";

import { acosBinary64 } from "../../internal/binary64/binary64Operations/acosBinary64";
import { hypotBinary64 } from "../../internal/binary64/binary64Operations/hypotBinary64";
import { RAD2DEG } from "../../internal/rotation/quaternion/RAD2DEG";

/**
 * Shared visual-approximation policy and deterministic error evaluators.
 *
 * Every check enforces inclusive final-output bounds from {@link POLICY}
 * (`<= 0.5 deg` shortest rotation, `<= 0.5%` local-space position and size).
 * Zero references never fall back to an arbitrary unit or world-origin distance;
 * callers must supply a positive characteristic extent when the reference is zero.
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
   * Equivalent quaternions `q` and `-q` have error `0`. Returns `NaN` when either
   * quaternion cannot be normalized.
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
    const dot: number =
      (ax * ex + ay * ey + az * ez + aw * ew) / (aNorm * eNorm);
    const clamped: number = Math.min(1, Math.abs(dot));
    return 2 * acosBinary64(clamped) * RAD2DEG;
  }

  /**
   * Whether the shortest orientation difference between `actual` and `expected`
   * lies within `maxDegrees` inclusive (default `POLICY.maxRotationDegrees = 0.5`).
   */
  export function withinRotation(
    actual: IAutoMovieQuaternion,
    expected: IAutoMovieQuaternion,
    maxDegrees: number = POLICY.maxRotationDegrees,
  ): boolean {
    if (!(maxDegrees >= 0 && maxDegrees < Infinity)) return false;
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
   * When `referenceExtent === 0`, uses the documented positive `characteristicExtent`;
   * returns `NaN` when neither yields a positive finite scale (no arbitrary 1 m fallback).
   */
  export function positionTolerance(
    referenceExtent: number,
    characteristicExtent?: number,
    maxRelative: number = POLICY.maxRelativePosition,
  ): number {
    if (!(maxRelative >= 0 && maxRelative < Infinity)) return NaN;
    if (referenceExtent < 0 || referenceExtent === Infinity) return NaN;
    const scale: number | undefined =
      referenceExtent > 0 ? referenceExtent : characteristicExtent;
    if (scale === undefined || !(scale > 0 && scale < Infinity)) return NaN;
    return maxRelative * scale;
  }

  /**
   * Whether the local-space displacement between `actual` and `expected` lies
   * within `maxRelative` (default `0.005`) of `referenceExtent` (or positive
   * `characteristicExtent` when `referenceExtent === 0`), inclusive.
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
   * When `referenceSize === 0`, uses the documented positive `characteristicExtent`;
   * returns `NaN` when neither yields a positive finite scale.
   */
  export function sizeTolerance(
    referenceSize: number,
    characteristicExtent?: number,
    maxRelative: number = POLICY.maxRelativeSize,
  ): number {
    if (!(maxRelative >= 0 && maxRelative < Infinity)) return NaN;
    const magnitude: number = Math.abs(referenceSize);
    if (magnitude === Infinity) return NaN;
    const scale: number | undefined =
      magnitude > 0 ? magnitude : characteristicExtent;
    if (scale === undefined || !(scale > 0 && scale < Infinity)) return NaN;
    return maxRelative * scale;
  }

  /**
   * Whether `|actualSize - expectedSize|` lies within `maxRelative` (default `0.005`)
   * of `|expectedSize|` (or positive `characteristicExtent` when `expectedSize === 0`),
   * inclusive.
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
