import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { axisAngle } from "../../internal/rotation/quaternion/axisAngle";
import { multiply as multiplyRecord } from "../../internal/rotation/quaternion/multiply";
import { readRotatedVector } from "../../internal/rotation/readRotatedVector";

/**
 * Rotations of the triples of {@link AutoMovieGeometrySolidVector}, as the four
 * numbers x, y, z and w.
 *
 * Inputs are read without mutation, and results are fresh tuples. The
 * calculations are those of `AutoMovieGeometryQuaternion`.
 */
export namespace AutoMovieGeometrySolidQuaternion {
  /**
   * The right-handed turn about an axis.
   *
   * @param axis The axis, of any finite length. A zero axis gives no turn.
   * @param degrees The turn, degrees.
   * @returns The unit quaternion.
   */
  export function fromAxisAngle(
    axis: Readonly<AutoMovieVector3Tuple>,
    degrees: number,
  ): AutoMovieQuaternionTuple {
    const { x, y, z, w }: IAutoMovieQuaternion = axisAngle(
      { x: axis[0], y: axis[1], z: axis[2] },
      degrees,
    );
    return [x, y, z, w];
  }

  /**
   * The Hamilton product of two rotations, of which the right one acts first.
   *
   * @param p Left operand.
   * @param q Right operand.
   * @returns `p q`.
   */
  export function multiply(
    p: Readonly<AutoMovieQuaternionTuple>,
    q: Readonly<AutoMovieQuaternionTuple>,
  ): AutoMovieQuaternionTuple {
    const { x, y, z, w }: IAutoMovieQuaternion = multiplyRecord(
      { x: p[0], y: p[1], z: p[2], w: p[3] },
      { x: q[0], y: q[1], z: q[2], w: q[3] },
    );
    return [x, y, z, w];
  }

  /**
   * A vector turned by a rotation.
   *
   * @param q The unit quaternion.
   * @param v The vector.
   * @returns The turned vector.
   */
  export function rotate(
    q: Readonly<AutoMovieQuaternionTuple>,
    v: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return readRotatedVector(
      { x: q[0], y: q[1], z: q[2], w: q[3] },
      { x: v[0], y: v[1], z: v[2] },
      (x: number, y: number, z: number): AutoMovieVector3Tuple => [x, y, z],
      undefined,
    );
  }
}
