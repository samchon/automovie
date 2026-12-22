import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Turn the seat of a wearable that looks the same from several sides so that the
 * hand on it is on the side of its own shoulder.
 *
 * The turn is about the Y of the seat. A round one brings the hand into the plane
 * of that axis and the shoulder, a half one takes the nearer of its two ways.
 *
 * @param seat The frame that the wear site is to take, in the world.
 * @param hand Where the hand holds the prop, in the frame of the wear site.
 * @param shoulder The shoulder of the hand, in the world.
 */
export function turnWearSeat(seat: Frame, hand: Vector, shoulder: Vector, symmetry: "round" | "half"): Frame {
  const from: Vector = Rigid.prepareLocalPoint(seat)(shoulder);
  // A hand or a shoulder on the axis is on no side of it.
  if (Math.hypot(hand.x, hand.z) === 0 || Math.hypot(from.x, from.z) === 0) return seat;
  const angle: number = symmetry === "round"
    ? (Math.atan2(from.x, from.z) - Math.atan2(hand.x, hand.z)) * Rotations.RAD2DEG
    : hand.x * from.x + hand.z * from.z < 0 ? 180 : 0;
  return angle === 0 ? seat
    : { position: seat.position, rotation: Q.multiply(seat.rotation, Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(angle)) };
}
