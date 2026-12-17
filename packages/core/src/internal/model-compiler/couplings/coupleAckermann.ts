import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelCouplingAckermann,
} from "@automovie/interface";

/**
 * A road wheel's angle over the turn of the steering wheel.
 *
 * Follows `PxVehicleAckermannSteerUpdate` of PhysX `f87feb8a73`
 * (`physx/source/physxvehicle/src/steering/VhSteeringFunctions.cpp`,
 * Apache-2.0), where a wheel a track's width farther from the centre steers by
 * `atan(wheelBase / (trackWidth + wheelBase / tan(yaw)))`. Here the yaw is the
 * axle's middle and the width the wheel's own offset toward the centre, and both
 * sides are multiplied by the tangent so that a straight wheel needs no case.
 *
 * Each side of rest has equal rows.
 *
 * @param range The steering wheel's least and greatest turn, degrees.
 * @throws {Error} If the axle's middle turns a right angle or a size is not
 *   positive.
 */
export function coupleAckermann(
  { ratio, wheelbase, offset, step }: IAutoMovieModelCouplingAckermann,
  [least, most]: readonly [least: number, most: number],
): IAutoMovieAffordanceCoupling.IPoint[] {
  for (const [name, value] of Object.entries({ ratio, wheelbase, step }))
    if (!(value > 0 && value < Infinity))
      throw new Error(`its ${name} of ${value} is not a positive number`);
  if (!(Math.max(-least, most) / ratio < 90))
    throw new Error(
      `${Math.max(-least, most)} degrees at the steering wheel turn the axle's middle a right angle or more`,
    );

  function row(leader: number): IAutoMovieAffordanceCoupling.IPoint {
    const tangent: number = Math.tan((leader / ratio) * (Math.PI / 180));
    return {
      leader,
      follower:
        (Math.atan2(wheelbase * tangent, wheelbase - offset * tangent) * 180) /
        Math.PI,
    };
  }
  function side(end: number): IAutoMovieAffordanceCoupling.IPoint[] {
    const rows: number = Math.ceil(Math.abs(end) / ratio / step);
    return Array.from(
      { length: rows },
      (_, k: number): IAutoMovieAffordanceCoupling.IPoint =>
        row(k + 1 === rows ? end : (end * (k + 1)) / rows),
    );
  }
  return [...side(least).reverse(), row(0), ...side(most)];
}
