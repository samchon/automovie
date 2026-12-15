import {
  type IAutoMovieJointAxes,
  type IAutoMovieSwingTwistBasis,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { SWING_TWIST_RAYS } from "../../internal/kinematics/swing-twist/SWING_TWIST_RAYS";
import { prepareSwingTwistAzimuth } from "../../internal/kinematics/swing-twist/prepareSwingTwistAzimuth";
import { prepareSwingTwistDirection } from "../../internal/kinematics/swing-twist/prepareSwingTwistDirection";
import { prepareSwingTwistRay } from "../../internal/kinematics/swing-twist/prepareSwingTwistRay";
import { swingTwistBasisFromNormalized } from "../../internal/kinematics/swing-twist/swingTwistBasisFromNormalized";
import { swingTwistBasisOf } from "../../internal/kinematics/swing-twist/swingTwistBasisOf";
import { RAD2DEG } from "../../internal/rotation/quaternion/RAD2DEG";
import { clamp as clampOwner } from "../../internal/scalar-arithmetic/scalarArithmetic/clamp";

/**
 * The frame a ball joint's swing and twist are read in: its unit axes, the
 * great circle (azimuth) a direction lies on, the direction a swing along a
 * circle reaches, and the clamp the reading shares; angles wrap and alias by
 * the engine's `wrapDegrees` and `nearestAngleAlias`.
 *
 * `swingTwistRange` reads and bounds a rotation, and the region's radius table
 * is built in the same frame; both take it from here so
 * the frame is written once.
 */
export namespace AutoMovieCoreSwingTwistBasis {
  /** Degrees per radian. */
  export const DEG: number = RAD2DEG;

  /**
   * The great circles from the rest direction the swing region's radius is read
   * on.
   */
  export const RAYS: number = SWING_TWIST_RAYS;

  /**
   * The frame of a joint's axes, admitted and normalized
   * (`normalizeJointAxes`). A prepared joint carries its frame
   * (`IAutoMoviePreparedJointRotationFrame.swing`).
   *
   * @param axes The joint's clinical axes.
   * @returns The unit axes.
   */
  export function of(
    axes: IAutoMovieJointAxes,
  ): IAutoMovieSwingTwistBasis.IBasis {
    return swingTwistBasisOf(axes);
  }

  /**
   * Assemble the swing frame on axes already admitted by normalizeJointAxes.
   * The caller keeps that frozen normalized basis unchanged for its operation.
   *
   * @param basis The admitted orthonormal clinical axes.
   * @returns A fresh swing frame borrowing its axes and owning its circle cross
   *   product.
   */
  export function fromNormalized(
    basis: IAutoMovieJointAxes,
  ): IAutoMovieSwingTwistBasis.IBasis {
    return swingTwistBasisFromNormalized(basis);
  }

  /**
   * Prepare the reading of the great circle a direction lies on.
   *
   * @param basis The frame.
   * @returns The reader of a unit direction in the rest frame: degrees about
   *   the rest direction from `e1`.
   */
  export function prepareAzimuth(
    basis: IAutoMovieSwingTwistBasis.IBasis,
  ): (direction: IAutoMovieVector3) => number {
    return prepareSwingTwistAzimuth(basis);
  }

  /**
   * Prepare the direction a swing of some degrees along a great circle reaches.
   *
   * @param basis The frame.
   * @returns The reader of a swing, degrees from the rest direction, and a
   *   circle, degrees about the rest direction from `e1`: the unit direction.
   */
  export function prepareDirection(
    basis: IAutoMovieSwingTwistBasis.IBasis,
  ): (swing: number, azimuthDegrees: number) => IAutoMovieVector3 {
    return prepareSwingTwistDirection(basis);
  }

  /**
   * Prepare a frame's great circles for their repeated swing readings.
   *
   * @param basis The admitted frame.
   * @returns The reader of one circle, degrees from e1 about the rest axis,
   *   which gives the reader of a fresh direction for each supplied swing in
   *   degrees.
   */
  export function prepareRay(
    basis: IAutoMovieSwingTwistBasis.IBasis,
  ): (azimuthDegrees: number) => (swing: number) => IAutoMovieVector3 {
    return prepareSwingTwistRay(basis);
  }

  /**
   * A value held within an interval.
   *
   * @param value The value.
   * @param min The least.
   * @param max The greatest.
   * @returns The value, or the end it passes.
   */
  export function clamp(
    value: number,
    min: number,
    max: number,
  ): number {
    return clampOwner(value, min, max);
  }
}
