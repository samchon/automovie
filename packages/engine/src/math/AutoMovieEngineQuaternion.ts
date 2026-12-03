import type {
  IAutoMovieEuler,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternionNlerpDotThreshold } from "./AutoMovieEngineQuaternionNlerpDotThreshold";
import { AutoMovieEngineVector3 } from "./AutoMovieEngineVector3";
import { quaternionNormalizationDivisor } from "./internal/quaternionNormalizationDivisor";
import { readNormalizedQuaternion } from "./internal/readNormalizedQuaternion";
import { readNormalizedQuaternionScalars } from "./internal/readNormalizedQuaternionScalars";
import { readQuaternionAngle } from "./internal/readQuaternionAngle";
import { readQuaternionAngleAfterNormalization } from "./internal/readQuaternionAngleAfterNormalization";
import { readRotatedVector } from "./internal/readRotatedVector";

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
export namespace AutoMovieEngineQuaternion {
  /**
   * Create a quaternion for the identity rotation, with zero vector part and
   * scalar part one.
   */
  export function identity(): IAutoMovieQuaternion {
    return { x: 0, y: 0, z: 0, w: 1 };
  }

  /** Radians per degree, `π / 180`. */
  export const DEG2RAD: number = Math.PI / 180;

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
    return { x, y, z, w };
  }

  /**
   * Copy a quaternion's components into a fresh record, so a later edit of the
   * source leaves the copy unchanged.
   *
   * @param q The quaternion.
   * @returns The copy, without the source's further members.
   */
  export function copy(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return { x: q.x, y: q.y, z: q.z, w: q.w };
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
    return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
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
    return {
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    };
  }

  /**
   * Return a unit copy of a quaternion. An all-zero input yields identity.
   *
   * Extreme finite magnitudes are scaled before taking the norm. Nonfinite
   * components can propagate.
   */
  export function normalize(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return readNormalizedQuaternion(q, create, undefined);
  }
  /**
   * Return the conjugate normalized to a unit quaternion.
   *
   * This is the reverse rotation for a unit input. A zero input yields
   * identity. The result is a fresh quaternion.
   */
  export function inverse(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return readNormalizedQuaternionScalars(
      -q.x,
      -q.y,
      -q.z,
      q.w,
      create,
      undefined,
    );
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
    const x: number = axis.x;
    const y: number = axis.y;
    const z: number = axis.z;
    const divisor: number = quaternionNormalizationDivisor(x, y, z);
    const direction: IAutoMovieVector3 = {
      x: x / divisor,
      y: y / divisor,
      z: z / divisor,
    };
    const length: number = axisLength(direction);
    if (length === 0) return identity;
    return (angleDeg: number): IAutoMovieQuaternion => {
      const half: number = (angleDeg * DEG2RAD) / 2;
      const s: number = Math.sin(half) / length;
      return {
        x: direction.x * s,
        y: direction.y * s,
        z: direction.z * s,
        w: Math.cos(half),
      };
    };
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
    const aboutX: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
      {
        x: 1,
        y: 0,
        z: 0,
      },
    );
    const aboutY: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    const aboutZ: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return (euler: IAutoMovieEuler): IAutoMovieQuaternion => {
      let result: IAutoMovieQuaternion = identity();
      for (const letter of euler.order) {
        if (letter !== "X" && letter !== "Y" && letter !== "Z")
          throw new TypeError(
            `Euler order ${euler.order} names no axis ${letter}`,
          );
        const factor: IAutoMovieQuaternion =
          letter === "X"
            ? aboutX(euler.x)
            : letter === "Y"
              ? aboutY(euler.y)
              : aboutZ(euler.z);
        result = multiply(result, factor);
      }
      return result;
    };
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
    return readRotatedVector(q, v, AutoMovieEngineVector3.create, undefined);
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
    return readRotatedVector(q, v, writeRotated, out);
  }

  /** Read only the Y coordinate of a vector rotated by a unit quaternion. */
  export function rotateVectorY(
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
  ): number {
    const tx: number = 2 * (q.y * v.z - q.z * v.y);
    const ty: number = 2 * (q.z * v.x - q.x * v.z);
    const tz: number = 2 * (q.x * v.y - q.y * v.x);
    const y: number = v.y + q.w * ty + (q.z * tx - q.x * tz);
    return Math.abs(y) < Infinity
      ? y
      : readRotatedVector(q, v, rotatedY, undefined);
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
    const first: IAutoMovieQuaternion = { x: a.x, y: a.y, z: a.z, w: a.w };
    const bx: number = b.x;
    const by: number = b.y;
    const bz: number = b.z;
    const bw: number = b.w;
    const cosine: number =
      first.x * bx + first.y * by + first.z * bz + first.w * bw;
    const sign: number = cosine < 0 ? -1 : 1;
    const x: number = bx * sign;
    const y: number = by * sign;
    const z: number = bz * sign;
    const w: number = bw * sign;
    const shortestCosine: number = cosine * sign;
    if (shortestCosine > AutoMovieEngineQuaternionNlerpDotThreshold) {
      // The chord, normalized where the shorter arc is nearly parallel.
      const dx: number = x - first.x;
      const dy: number = y - first.y;
      const dz: number = z - first.z;
      const dw: number = w - first.w;
      return (ratio: number): IAutoMovieQuaternion =>
        readNormalizedQuaternionScalars(
          first.x + dx * ratio,
          first.y + dy * ratio,
          first.z + dz * ratio,
          first.w + dw * ratio,
          create,
          undefined,
        );
    }
    const theta: number = Math.acos(shortestCosine);
    const sine: number = Math.sin(theta);
    return (ratio: number): IAutoMovieQuaternion => {
      const wa: number = Math.sin((1 - ratio) * theta) / sine;
      const wb: number = Math.sin(ratio * theta) / sine;
      // acos loses relative accuracy as cos approaches the switch threshold, so
      // the weights alone leave a norm error near 1e-13; normalize like nlerp.
      return readNormalizedQuaternionScalars(
        first.x * wa + x * wb,
        first.y * wa + y * wb,
        first.z * wa + z * wb,
        first.w * wa + w * wb,
        create,
        undefined,
      );
    };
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
    return readQuaternionAngle(a, b);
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
    return readQuaternionAngleAfterNormalization(a, b);
  }

  /*
   * Length of an axis already scaled to keep its squares representable.
   */
  function axisLength(axis: IAutoMovieVector3): number {
    return Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
  }

  /*
   * Write a completed rotation into the caller's record.
   */
  function writeRotated(
    x: number,
    y: number,
    z: number,
    out: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    out.x = x;
    out.y = y;
    out.z = z;
    return out;
  }

  /*
   * Read only Y after recovering an overflowing rotation.
   */
  function rotatedY(_x: number, y: number): number {
    return y;
  }
}
