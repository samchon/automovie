import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { readAxisAngleScalars } from "../../internal/rotation/readAxisAngleScalars";
import { readQuaternionProduct } from "../../internal/rotation/readQuaternionProduct";
import { readRotatedVectorScalars } from "../../internal/rotation/readRotatedVectorScalars";
import { recoverVectorRotation } from "../../internal/rotation/recoverVectorRotation";

function quaternion(x: number, y: number, z: number, w: number): AutoMovieQuaternionTuple {
  return [x, y, z, w];
}

function vector(x: number, y: number, z: number): AutoMovieVector3Tuple {
  return [x, y, z];
}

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
    return readAxisAngleScalars(axis[0], axis[1], axis[2], degrees, quaternion);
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
    return readQuaternionProduct(
      p[0], p[1], p[2], p[3], q[0], q[1], q[2], q[3], quaternion,
    );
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
    return readRotatedVectorScalars(
      q[0], q[1], q[2], q[3], v[0], v[1], v[2], vector, undefined, recoverVectorRotation,
    );
  }
}
