import type {
  IAutoMovieEuler,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  DEG2RAD as DEG2RADQuaternion,
  angleAfterNormalize as angleAfterNormalizeQuaternion,
  angle as angleQuaternion,
  copy as copyQuaternion,
  create as createQuaternion,
  dot as dotQuaternion,
  identity as identityQuaternion,
  inverse as inverseQuaternion,
  multiply as multiplyQuaternion,
  normalize as normalizeQuaternion,
  prepareAxisAngle as prepareAxisAngleQuaternion,
  prepareFromEuler as prepareFromEulerQuaternion,
  prepareSlerp as prepareSlerpQuaternion,
  rotateVectorInto as rotateVectorIntoQuaternion,
  rotateVector as rotateVectorQuaternion,
  rotateVectorY as rotateVectorYQuaternion,
} from "../../internal/rotation/quaternion";

/**
 * Pure quaternion math over {@link IAutoMovieQuaternion}, components `(x, y, z,
 * w)` in glTF order.
 *
 * Quaternions are the engine's internal rotation representation: the model
 * writes joint angles in degrees, `jointToQuaternion` turns them into
 * quaternions, and the renderer consumes those. Unless a function says
 * otherwise, a rotation argument must be a unit quaternion. Functions that
 * write into caller-owned records identify those records in their contracts.
 */
export namespace AutoMovieGeometryQuaternion {
  /**
   * Create a quaternion for the identity rotation, with zero vector part and
   * scalar part one.
   */
  export function identity(): IAutoMovieQuaternion {
    return identityQuaternion();
  }

  /** Radians per degree, `π / 180`. */
  export const DEG2RAD: number = DEG2RADQuaternion;

  /**
   * Create a quaternion from its components, stored as given without
   * normalization.
   *
   * @param x The X component of the vector part.
   * @param y The Y component of the vector part.
   * @param z The Z component of the vector part.
   * @param w The scalar part.
   * @returns A fresh record.
   */
  export function create(
    x: number,
    y: number,
    z: number,
    w: number,
  ): IAutoMovieQuaternion {
    return createQuaternion(x, y, z, w);
  }

  /**
   * Copy a quaternion's components into a fresh record, so a later edit of the
   * source leaves the copy unchanged.
   *
   * @param q The quaternion.
   * @returns The copy, without the source's further members.
   */
  export function copy(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return copyQuaternion(q);
  }

  /**
   * Return the four-component dot product. For unit quaternions it is the
   * cosine of half the rotation between them, negative when they lie on
   * opposite hemispheres.
   *
   * @param a The first quaternion.
   * @param b The second quaternion.
   * @returns The sum of the component products.
   */
  export function dot(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): number {
    return dotQuaternion(a, b);
  }

  /**
   * Return the Hamilton product of two quaternions.
   *
   * For rotations, the right operand acts first. Unit inputs produce a unit
   * rotation to rounding, and the result is fresh.
   */
  export function multiply(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return multiplyQuaternion(a, b);
  }

  /**
   * Return a unit copy of a quaternion. An all-zero input yields identity.
   *
   * Extreme finite magnitudes are scaled before taking the norm. Nonfinite
   * components can propagate.
   */
  export function normalize(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return normalizeQuaternion(q);
  }
  /**
   * Return the conjugate normalized to a unit quaternion.
   *
   * This is the reverse rotation for a unit input. A zero input yields
   * identity. The result is a fresh quaternion.
   */
  export function inverse(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return inverseQuaternion(q);
  }
  /**
   * Snapshot an axis and return a function that builds its right-handed rotation
   * for each angle in degrees.
   *
   * The axis may have any finite nonzero magnitude. Later changes to the axis
   * do not change the reader. A zero axis yields identity and every sample is a
   * fresh quaternion.
   */
  export function prepareAxisAngle(
    axis: IAutoMovieVector3,
  ): (angleDeg: number) => IAutoMovieQuaternion {
    return prepareAxisAngleQuaternion(axis);
  }

  /**
   * Prepare the three axis readers of intrinsic Euler angles and return a
   * function that builds a quaternion from each Euler angle record in degrees.
   *
   * Each read multiplies the axis rotations in the record's order. For XYZ this
   * forms qX times qY times qZ. An order letter naming no axis throws a
   * `TypeError` at the read. Every read is a fresh quaternion.
   */
  export function prepareFromEuler(): (
    euler: IAutoMovieEuler,
  ) => IAutoMovieQuaternion {
    return prepareFromEulerQuaternion();
  }

  /**
   * Rotate a vector by a unit quaternion and return a fresh vector.
   *
   * Normalize the quaternion first if its unit length is unknown. The direct
   * formula is retained for representable components even when a separate
   * component needs overflow recovery.
   */
  export function rotateVector(
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return rotateVectorQuaternion(q, v);
  }

  /**
   * Rotate a vector into a caller-owned record.
   *
   * The unit quaternion applies the active right-handed rotation `q (v, 0) q⁻¹`.
   * For a source-to-destination rotation, supply `v` in the source frame.
   * The result is in the destination frame, in the same units as `v`.
   * For example, a positive quarter turn about +Z takes +X to +Y.
   *
   * Normalize `q` before calling if its unit length is unknown. The direct
   * path allocates no objects. Overflow recovery may use temporary vectors.
   * Both paths share {@link rotateVector}'s arithmetic and IEEE 754 behavior.
   *
   * The output ownership follows ozz-animation's MIT-licensed
   * {@link https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/include/ozz/animation/runtime/local_to_model_job.h#L115 | LocalToModelJob.output}.
   *
   * @param q The unit quaternion mapping the source frame to the destination.
   * @param v The vector in the source frame.
   * @param out A writable record owned by this caller. It may be `v` itself.
   *   The function reads the inputs before overwriting only `out.x`, `out.y`
   *   and `out.z`. Keep it separate from `q` and any value you need to retain.
   * @returns The same `out` record, with each component `Object.is`-equal to
   *   {@link rotateVector} on the original inputs, including after recovery.
   */
  export function rotateVectorInto(
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
    out: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return rotateVectorIntoQuaternion(q, v, out);
  }

  /** Read only the Y coordinate of a vector rotated by a unit quaternion. */
  export function rotateVectorY(
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
  ): number {
    return rotateVectorYQuaternion(q, v);
  }

  /**
   * Snapshot two unit rotations for interpolation along their shorter arc.
   *
   * The reader depends on the ratio and the stored endpoints. Later endpoint
   * edits do not affect it. A ratio outside zero through one extrapolates.
   * Near-coincident endpoints use normalized linear interpolation. Each read
   * returns a fresh unit rotation.
   */
  export function prepareSlerp(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): (ratio: number) => IAutoMovieQuaternion {
    return prepareSlerpQuaternion(a, b);
  }

  /**
   * Measure the shortest angle between two unit rotations in radians.
   *
   * The result is from zero through pi. Negating either quaternion leaves its
   * geometric rotation and separation unchanged.
   */
  export function angle(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): number {
    return angleQuaternion(a, b);
  }

  /**
   * Measure the shortest angle after independently normalizing the first
   * quaternion.
   *
   * This performs the first normalization and then the angle calculation,
   * retaining their separate rounding and zero/nonfinite behavior.
   */
  export function angleAfterNormalize(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): number {
    return angleAfterNormalizeQuaternion(a, b);
  }
}
