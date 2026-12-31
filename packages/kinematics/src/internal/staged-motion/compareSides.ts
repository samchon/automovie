import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ISpin } from "../motion-measuring/ISpin";
import type { ISeam } from "./ISeam";
import { SEAM_ROUNDING } from "./SEAM_ROUNDING";

/**
 * Part of a value, for each second of the shorter piece, by which the rates at a knot may
 * differ. The coefficients of a cubic divide a difference of two values by its length, so
 * they carry the rounding of the values as an error of the rate.
 */
const DIVIDED: number = 64 * Number.EPSILON;

/**
 * Tell how far the value and the rate at the end of one piece lie from those at the begin
 * of the next, and how far rounding alone may part them.
 *
 * Compare the two rotations on the same hemisphere. At the rounding limit twice
 * their chord gives the angle in radians. Their angular velocities use the same axes.
 *
 * @param width Number of components, 4 for an attitude.
 */
export function compareSides(
  width: number,
  left: compareSides.IPiece,
  right: compareSides.IPiece,
): Pick<ISeam, "value" | "valueSpan" | "rate" | "rateSpan"> {
  const span: number = Math.min(left.seconds, right.seconds);
  if (width === 4) {
    const a: Pick<ISpin, "rotation" | "turning"> = attitudeAt(
      left,
      left.seconds,
    );
    const b: Pick<ISpin, "rotation" | "turning"> = attitudeAt(right, 0);
    const sign: number = AutoMovieGeometryQuaternion.dot(a.rotation, b.rotation) < 0 ? -1 : 1;
    const x: number = a.rotation.x - sign * b.rotation.x;
    const y: number = a.rotation.y - sign * b.rotation.y;
    const z: number = a.rotation.z - sign * b.rotation.z;
    const w: number = a.rotation.w - sign * b.rotation.w;
    return {
      value: 2 * Math.sqrt(x * x + y * y + z * z + w * w),
      valueSpan: SEAM_ROUNDING,
      rate: AutoMovieGeometryVector3.distance(a.turning, b.turning),
      rateSpan: SEAM_ROUNDING * Math.max(1, AutoMovieGeometryVector3.length(b.turning)) + (2 * DIVIDED) / span,
    };
  }
  let [size, speed, apart, bent]: [number, number, number, number] = [
    0, 0, 0, 0,
  ];
  for (let component: number = 0; component < width; ++component) {
    const last: number = left.first + 4 * component;
    const next: number = right.first + 4 * component;
    const value: number = right.coefficients[next]!;
    const rate: number = right.coefficients[next + 1]!;
    const jump: number = value -
      AutoMovieGeometryCubicPieceOperations.cubicValue(left.coefficients, last, left.seconds);
    const bend: number = rate -
      AutoMovieGeometryCubicPieceOperations.cubicRate(left.coefficients, last, left.seconds);
    size += value * value;
    speed += rate * rate;
    apart += jump * jump;
    bent += bend * bend;
  }
  return {
    value: Math.sqrt(apart),
    valueSpan: SEAM_ROUNDING * Math.max(1, Math.sqrt(size)),
    rate: Math.sqrt(bent),
    rateSpan: SEAM_ROUNDING * Math.max(1, Math.sqrt(speed)) + (DIVIDED * Math.sqrt(size)) / span,
  };
}

/**
 * Read the rotation and angular velocity in radians per second at one end of a cubic.
 *
 * For the stored quaternion p, the vector part of 2 p' conjugate(p) / |p|² is
 * unchanged by normalization. The derivative of its length contributes only
 * to the scalar part.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake/blob/master/math/quaternion.h): quaternion derivatives and angular velocity, here expressed in the parent frame.
 */
function attitudeAt(
  { coefficients, first }: compareSides.IPiece,
  seconds: number,
): Pick<ISpin, "rotation" | "turning"> {
  const read = (offset: number): number => seconds === 0
    ? coefficients[first + offset]!
    : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, first + offset, seconds);
  const rate = (offset: number): number => seconds === 0
    ? coefficients[first + offset + 1]!
    : AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, first + offset, seconds);
  const p: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.create(read(0), read(4), read(8), read(12));
  const derivative: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.create(
    rate(0),
    rate(4),
    rate(8),
    rate(12),
  );
  const product: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(derivative, {
    x: -p.x,
    y: -p.y,
    z: -p.z,
    w: p.w,
  });
  return {
    rotation: AutoMovieGeometryQuaternion.normalize(p),
    turning: AutoMovieGeometryVector3.scale(product, 2 / AutoMovieGeometryQuaternion.dot(p, p)),
  };
}

export namespace compareSides {
  /** One piece of a curve. */
  export interface IPiece {
    /** The list that holds its coefficients. */
    readonly coefficients: Float64Array;

    /** Where the first of them stands. */
    readonly first: number;

    /** Length of the piece, seconds. */
    readonly seconds: number;
  }
}
