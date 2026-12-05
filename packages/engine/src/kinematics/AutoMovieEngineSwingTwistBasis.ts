import type {
  IAutoMovieJointAxes,
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { normalizeClinicalJointAxes } from "../internal/kinematics/joint-axes/normalizeClinicalJointAxes";

/**
 * The frame a ball joint's swing and twist are read in: its unit axes, the
 * great circle (azimuth) a direction lies on, the direction a swing along a
 * circle reaches, and the clamp the reading shares; angles wrap and alias by
 * the engine's `wrapDegrees` and `nearestAngleAlias`.
 *
 * `swingTwistRange` reads and bounds a rotation, and the region's radius table
 * is built in the same frame (`swingTwistRegion`); both take it from here so
 * the frame is written once.
 */
export namespace AutoMovieEngineSwingTwistBasis {
  /** Degrees per radian. */
  export const DEG: number = 180 / Math.PI;

  /**
   * The great circles from the rest direction the swing region's radius is read
   * on.
   */
  export const RAYS: number = 360;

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
    return fromNormalized(
      normalizeClinicalJointAxes(axes, "swingTwistRange axes"),
    );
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
    const u: IAutoMovieVector3 = basis.twist;
    const e1: IAutoMovieVector3 = basis.flexion;
    return {
      u,
      f: basis.flexion,
      a: basis.abduction,
      e1,
      e2: AutoMovieEngineVector3.cross(u, e1),
    };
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
    return (direction: IAutoMovieVector3): number =>
      Math.atan2(
        AutoMovieEngineVector3.dot(direction, basis.e2),
        AutoMovieEngineVector3.dot(direction, basis.e1),
      ) * DEG;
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
    const onRay: IOnRay = prepareDirectionOnRay(basis);
    return (swing: number, azimuthDegrees: number): IAutoMovieVector3 => {
      const turn: number = azimuthDegrees / DEG;
      return onRay(swing / DEG, Math.cos(turn), Math.sin(turn));
    };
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
    const onRay: IOnRay = prepareDirectionOnRay(basis);
    return (
      azimuthDegrees: number,
    ): ((swing: number) => IAutoMovieVector3) => {
      const angle: number = azimuthDegrees / DEG;
      const cosine: number = Math.cos(angle);
      const sine: number = Math.sin(angle);
      return (swing: number): IAutoMovieVector3 =>
        onRay(swing / DEG, cosine, sine);
    };
  }

  /**
   * A value held within an interval.
   *
   * @param value The value.
   * @param min The least.
   * @param max The greatest.
   * @returns The value, or the end it passes.
   */
  export function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }
}

/**
 * Prepare a basis's direction at a swing and azimuth.
 *
 * The swing weights are shared, and each component keeps its original
 * grouping.
 */
function prepareDirectionOnRay(
  basis: IAutoMovieSwingTwistBasis.IBasis,
): IOnRay {
  return (
    swingRadians: number,
    azimuthCosine: number,
    azimuthSine: number,
  ): IAutoMovieVector3 => {
    const c: number = Math.cos(swingRadians);
    const sine: number = Math.sin(swingRadians);
    const f: number = sine * azimuthCosine;
    const a: number = sine * azimuthSine;
    return {
      x: basis.u.x * c + (basis.e1.x * f + basis.e2.x * a),
      y: basis.u.y * c + (basis.e1.y * f + basis.e2.y * a),
      z: basis.u.z * c + (basis.e1.z * f + basis.e2.z * a),
    };
  };
}

/** Read the direction at a swing in radians and an azimuth cosine and sine. */
type IOnRay = (
  swingRadians: number,
  azimuthCosine: number,
  azimuthSine: number,
) => IAutoMovieVector3;
