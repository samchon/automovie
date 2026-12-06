import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeMotorcycle,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A vehicle archetype's sheet drives its own entity through the vehicle law as
 * the archetype's geometry says.
 *
 * Scenarios:
 *
 * 1. A car through a steady left arc of radius `R`: its steering wheel turns
 *    `ratio · atan(L / R_r)` with `R_r = sqrt(R² − (L/2)²)`, and the car's own
 *    coupling then steers the front road wheels to `atan(L / (R_r ∓ w/2))`
 *    within the steering table's hundredth of a degree; each road wheel has
 *    rolled the root's distance times `hypot(R_r − x, z + L/2) / R` over its
 *    radius.
 * 2. A bicycle along a straight: its crank turns `360 s / (π D · 34/17)` degrees
 *    and both wheels `360 s / (π D)`, wrapped into their turn.
 * 3. A motorcycle through a steady left arc at `v`: its root's up leans `atan(v² /
 *    (g R))` from vertical, toward the turn's inside.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the car's steering and Ackermann coupling, the bicycle's crank and wheels, the motorcycle's lean and the closed form each is held to.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real archetypes' sheets over their own entities through `AutoMovieMotionVehicle.drive` and reads the planned poses, articulating the car to read its coupled wheels.
 * @evidence contracts/development/testing.md#independent-expectations The Ackermann angles, each wheel's roll about the turn centre, the crank's development and the lean come from the archetype's dimensions and closed forms; a wrong track, rear offset, gear or link fails them.
 */
export function test_archetypes_vehicles_sheets(): void {
  // 1. The car through a steady arc.
  const car: ReturnType<typeof AutoMovieArchetypeCar.create> =
    AutoMovieArchetypeCar.create({ kind: "hatchback" }, 3);
  const sheet: IAutoMovieVehicleAckermann<AutoMovieArchetypeCar.Affordance> =
    AutoMovieArchetypeCar.vehicle(car);
  const L: number = car.dimensions.wheelbase!;
  const R: number = 12;
  const arc: IAutoMovieMotionTrajectory.IPlan = planned({
    start: { x: 0, z: 0, heading: 0 },
    cruise: 2,
    startSpeed: 2,
    endSpeed: 2,
    legs: [{ kind: "turn", radius: R, angle: 30 }],
  });
  const driven: IAutoMovieMotionEntityPlan<string> = drive(car, sheet, arc);
  const Rr: number = Math.sqrt(R * R - (L / 2) ** 2);
  const seconds: number = arc.end * 0.6;
  const pose: IAutoMovieMotionPose<string> = driven.pose(seconds);
  const column: number = pose.travels.wheel!;
  TestValidator.predicate(
    "the steering wheel turns ratio times the bicycle model's angle",
    nclose(column, sheet.ratio * degrees(Math.atan(L / Rr)), 1e-9),
  );
  const steered = car.articulate({ wheel: column });
  for (const [id, side] of [
    ["frontLeftWheel", 1],
    ["frontRightWheel", -1],
  ] as const)
    TestValidator.predicate(
      `the coupled ${id} takes its Ackermann angle`,
      Math.abs(
        steered.travel(id) -
          degrees(Math.atan(L / (Rr - (side * sheet.track) / 2))),
      ) < 0.01,
    );
  const distance: number = arc.at(seconds).distance;
  for (const wheel of sheet.wheels) {
    const at: IAutoMovieVector3 = car.affordance(wheel.spin).frame.translation;
    const rolled: number = (distance * Math.hypot(Rr - at.x, at.z + L / 2)) / R;
    TestValidator.predicate(
      `${wheel.spin} rolls its own path about the turn centre`,
      nclose(
        pose.travels[wheel.spin]!,
        wrapped(degrees(rolled / wheel.radius)),
        1e-7,
      ),
    );
  }

  // 2. The bicycle along a straight.
  const bicycle: ReturnType<typeof AutoMovieArchetypeBicycle.create> =
    AutoMovieArchetypeBicycle.create();
  const straight: IAutoMovieMotionTrajectory.IPlan = planned({
    start: { x: 0, z: 0, heading: 0 },
    cruise: 3,
    acceleration: 1,
    deceleration: 1,
    legs: [{ kind: "straight", length: 20 }],
  });
  const ridden: IAutoMovieMotionEntityPlan<string> = drive(
    bicycle,
    AutoMovieArchetypeBicycle.vehicle(bicycle),
    straight,
  );
  const D: number = bicycle.dimensions.wheelDiameter!;
  for (const t of [straight.end * 0.7, 1.3, straight.end * 0.2]) {
    const s: number = straight.at(t).distance;
    const travels: Partial<Record<string, number>> = ridden.pose(t).travels;
    TestValidator.predicate(
      `the crank at ${t} s turns 360 degrees per development`,
      nclose(travels.crank!, (360 * s) / (Math.PI * D * 2), 1e-7),
    );
    for (const id of ["frontSpin", "rearSpin"])
      TestValidator.predicate(
        `${id} at ${t} s rolls the distance`,
        nclose(travels[id]!, wrapped((360 * s) / (Math.PI * D)), 1e-7),
      );
  }

  // 3. The motorcycle leaning through a steady arc.
  const machine: ReturnType<typeof AutoMovieArchetypeMotorcycle.create> =
    AutoMovieArchetypeMotorcycle.create({ kind: "motorcycle" });
  const v: number = 3;
  const bend: IAutoMovieMotionTrajectory.IPlan = planned({
    start: { x: 0, z: 0, heading: 0 },
    cruise: v,
    startSpeed: v,
    endSpeed: v,
    legs: [{ kind: "turn", radius: 10, angle: 40 }],
  });
  const leaned: IAutoMovieMotionEntityPlan<string> = drive(
    machine,
    AutoMovieArchetypeMotorcycle.vehicle(machine),
    bend,
  );
  const t: number = bend.end / 2;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    leaned.pose(t).root.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bend.at(t).placement.rotation,
    { x: 1, y: 0, z: 0 },
  );
  TestValidator.predicate(
    "the motorcycle leans by the steady balance",
    nclose(
      Math.acos(up.y),
      Math.atan((v * v) / (AutoMovieEngineGravity.STANDARD * 10)),
      1e-9,
    ),
  );
  TestValidator.predicate(
    "the motorcycle leans toward the turn's inside",
    up.x * left.x + up.y * left.y + up.z * left.z > 0,
  );
}

/* A trajectory planned, or the test's failure. */
function planned(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* An archetype's sheet driven over its own entity, or the test's failure. */
function drive(
  model: Parameters<typeof AutoMovieEngineEntity.fromModel>[0],
  vehicle: IAutoMovieVehicle,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionEntityPlan<string> {
  const result = AutoMovieMotionVehicle.drive({
    entity: AutoMovieEngineEntity.fromModel(model),
    vehicle,
    trajectory,
  });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* Radians in degrees. */
function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/* Degrees wrapped into one turn from 0, a road wheel's joint range. */
function wrapped(value: number): number {
  return ((value % 360) + 360) % 360;
}
