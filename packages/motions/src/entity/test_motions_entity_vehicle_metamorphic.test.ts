import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * A vehicle's ride commutes with the symmetries of its trajectory: a mirror, a
 * shift in time and a rigid motion of the start; and it is bitwise
 * deterministic.
 *
 * Scenarios:
 *
 * 1. Mirror: the same trajectory turning right instead of left negates the column,
 *    swaps the knuckles with their signs flipped, and keeps every wheel's roll
 *    with left and right swapped.
 * 2. Time shift: the same trajectory started 3 s later reads the same pose 3 s later.
 * 3. Rigid motion: the same trajectory from another start point and heading gives the
 *    same link values, and a root moved by the one rigid motion that takes the
 *    first start placement to the second.
 * 4. Determinism: two plans from the same input read the same values, bit for bit,
 *    in sequential and in shuffled, repeated order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the three symmetries of a trajectory and the determinism they rest on.
 * @evidence contracts/development/testing.md#behavioral-verification Drives pairs of real trajectories through `AutoMovieMotionVehicle.drive` and compares only their planned poses.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is the other plan's value under the symmetry, never a value the law computed for itself; a handed rule, a clock read or an order dependence fails them.
 */
export function test_motions_entity_vehicle_metamorphic(): void {
  const base: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 6 },
      { kind: "turn", radius: 14, angle: 70 },
      { kind: "straight", length: 6 },
    ],
    cruise: 4,
    acceleration: 2,
    deceleration: 2,
    transition: 3,
  };
  const trajectory: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan(
    base,
  );
  const ride: IAutoMovieMotionEntityPlan = drive(trajectory);
  const seconds: number[] = Array.from(
    { length: 17 },
    (_: unknown, i: number): number =>
      trajectory.knots[0]! + (trajectory.end - trajectory.knots[0]!) * (i / 16),
  );

  // 1. Mirror.
  const mirrored: IAutoMovieMotionEntityPlan = drive(
    vehicleEntities.plan({
      ...base,
      legs: [
        { kind: "straight", length: 6 },
        { kind: "turn", radius: 14, angle: -70 },
        { kind: "straight", length: 6 },
      ],
    }),
  );
  for (const t of seconds) {
    const a: IAutoMovieMotionPose = ride.pose(t);
    const b: IAutoMovieMotionPose = mirrored.pose(t);
    TestValidator.predicate(
      `mirror at ${t}`,
      nclose(b.travels.column!, -a.travels.column!, 1e-9) &&
        nclose(b.travels.frontLeftWheel!, -a.travels.frontRightWheel!, 1e-9) &&
        nclose(b.travels.frontRightWheel!, -a.travels.frontLeftWheel!, 1e-9) &&
        nclose(b.travels.rearLeftSpin!, a.travels.rearRightSpin!, 1e-9) &&
        nclose(b.travels.frontRightSpin!, a.travels.frontLeftSpin!, 1e-9) &&
        nclose(b.root.position.x, -a.root.position.x, 1e-9) &&
        nclose(b.root.position.z, a.root.position.z, 1e-9),
    );
  }

  // 2. Time shift.
  const shifted: IAutoMovieMotionEntityPlan = drive(
    vehicleEntities.plan({ ...base, time: 3 }),
  );
  for (const t of seconds)
    TestValidator.predicate(
      `time shift at ${t}`,
      same(shifted.pose(t + 3), ride.pose(t), 1e-9),
    );

  // 3. Rigid motion.
  const moved: IAutoMovieMotionEntityPlan = drive(
    vehicleEntities.plan({ ...base, start: { x: 5, z: -2, heading: 40 } }),
  );
  const t0: number = trajectory.knots[0]!;
  const motion: IAutoMovieRigidTransform = between(
    ride.pose(t0).root,
    moved.pose(t0).root,
  );
  for (const t of seconds) {
    const a: IAutoMovieMotionPose = ride.pose(t);
    const b: IAutoMovieMotionPose = moved.pose(t);
    const expected: IAutoMovieRigidTransform = apply(motion, a.root);
    TestValidator.predicate(
      `rigid motion at ${t}`,
      vclose(b.root.position, expected.position, 1e-9) &&
        qclose(b.root.rotation, expected.rotation, 1e-9) &&
        sameTravels(a, b, 1e-9),
    );
  }

  // 4. Determinism.
  const again: IAutoMovieMotionEntityPlan = drive(trajectory);
  const sequential: string[] = seconds.map((t: number): string =>
    JSON.stringify(ride.pose(t)),
  );
  const shuffled: number[] = [...seconds.keys()].reverse().concat([3, 0, 9, 3]);
  for (const i of shuffled)
    TestValidator.equals(
      `bitwise at ${seconds[i]}`,
      JSON.stringify(again.pose(seconds[i]!)),
      sequential[i],
    );
}

/* Plan a car's ride, failing the case on a refusal. */
function drive(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionEntityPlan<vehicleEntities.CarLink> {
  const { entity, vehicle } = vehicleEntities.car();
  const result: IAutoMovieMotionVehicleDrive.IResult<vehicleEntities.CarLink> =
    AutoMovieMotionVehicle.drive({ entity, vehicle, trajectory });
  if (!result.success)
    throw new Error(`the ride is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}

/* Whether two poses agree within a tolerance. */
function same(
  a: IAutoMovieMotionPose,
  b: IAutoMovieMotionPose,
  eps: number,
): boolean {
  return (
    vclose(a.root.position, b.root.position, eps) &&
    qclose(a.root.rotation, b.root.rotation, eps) &&
    sameTravels(a, b, eps)
  );
}

/* Whether two poses' link values agree within a tolerance. */
function sameTravels(
  a: IAutoMovieMotionPose,
  b: IAutoMovieMotionPose,
  eps: number,
): boolean {
  const keys: string[] = Object.keys(a.travels);
  return (
    keys.length === Object.keys(b.travels).length &&
    keys.every((key: string): boolean =>
      nclose(
        (a.travels as Record<string, number>)[key]!,
        (b.travels as Record<string, number>)[key]!,
        eps,
      ),
    )
  );
}

/* The rigid motion that takes one placement to another. */
function between(
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    to.rotation,
    AutoMovieEngineQuaternion.inverse(from.rotation),
  );
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    from.position,
  );
  return {
    rotation,
    position: {
      x: to.position.x - turned.x,
      y: to.position.y - turned.y,
      z: to.position.z - turned.z,
    },
  };
}

/* A rigid motion applied to a placement. */
function apply(
  motion: IAutoMovieRigidTransform,
  placement: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    motion.rotation,
    placement.position,
  );
  return {
    position: {
      x: motion.position.x + turned.x,
      y: motion.position.y + turned.y,
      z: motion.position.z + turned.z,
    },
    rotation: AutoMovieEngineQuaternion.multiply(
      motion.rotation,
      placement.rotation,
    ),
  };
}
