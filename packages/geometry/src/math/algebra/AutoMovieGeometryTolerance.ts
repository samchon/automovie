import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieVisualApproximationPolicy,
} from "@automovie/interface";

import { RAD2DEG } from "../../internal/rotation/quaternion/RAD2DEG";
import { distance } from "../../internal/vectors/vector3/distance";
import { VISUAL_APPROXIMATION_POLICY } from "../../internal/visual-tolerance/VISUAL_APPROXIMATION_POLICY";
import { fitsRotationTolerance } from "../../internal/visual-tolerance/fitsRotationTolerance";
import { measureRotationError } from "../../internal/visual-tolerance/measureRotationError";
import { relativeTolerance } from "../../internal/visual-tolerance/relativeTolerance";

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
  export const POLICY: IAutoMovieVisualApproximationPolicy =
    VISUAL_APPROXIMATION_POLICY;

  /**
   * Shortest orientation difference between two quaternions, in degrees.
   *
   * Evaluates `2 * atan2(|vec(actual * conj(expected))|, |w(actual * conj(expected))|)`
   * so equal and antipodal (including 4-component non-axis and scaled) quaternions evaluate
   * to exact `0` without normalization or `1 - cos` cancellation loss. Returns `NaN` when
   * either quaternion has no direction.
   */
  export function rotationErrorDegrees(
    actual: IAutoMovieQuaternion,
    expected: IAutoMovieQuaternion,
  ): number {
    return measureRotationError(actual, expected) * RAD2DEG;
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
    return fitsRotationTolerance(actual, expected, maxDegrees);
  }

  /** Euclidean local-space positional displacement between two points. */
  export function positionError(
    actual: IAutoMovieVector3,
    expected: IAutoMovieVector3,
  ): number {
    return distance(actual, expected);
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
    return relativeTolerance(
      referenceExtent,
      characteristicExtent,
      maxRelative,
      POLICY.maxRelativePosition,
    );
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
    return (
      distance(actual, expected) <=
      positionTolerance(referenceExtent, characteristicExtent, maxRelative)
    );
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
    return relativeTolerance(
      Math.abs(referenceSize),
      characteristicExtent,
      maxRelative,
      POLICY.maxRelativeSize,
    );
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
    return (
      Math.abs(actualSize - expectedSize) <=
      sizeTolerance(expectedSize, characteristicExtent, maxRelative)
    );
  }
}
