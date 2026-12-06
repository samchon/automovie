import { AutoMovieArchetypeWheelchair } from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleDifferential,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A wheelchair's sheet drives its own entity as a differential vehicle: the
 * difference of its rear wheels' rolls is the track times the swept heading.
 *
 * Scenarios:
 *
 * 1. A wheelchair on a timed trajectory that bends left: at shuffled, repeated reads,
 *    `rightSpin − leftSpin` equals `w · Δψ · 360 / (π D)` degrees, wrapped into
 *    one turn, with `w` the drawn track and `Δψ` the heading swept since the
 *    start.
 * 2. The sheet names the two drawn rear spins at the drawn wheel radius, and its
 *    root lies on the rear axle's line.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the differential identity between the two rear wheels' rolls and the heading the chair sweeps.
 * @evidence contracts/development/testing.md#behavioral-verification Plans a real wheelchair's sheet over its own entity through `AutoMovieMotionVehicle.drive` on a timed trajectory and reads the planned poses at shuffled, repeated seconds.
 * @evidence contracts/development/testing.md#independent-expectations The expected difference comes from the chair's drawn spin affordances, its wheel diameter and the heading read off the planned root, never from the law's own roll; a wrong track, side or rear offset fails it.
 */
export function test_archetypes_vehicles_wheelchair_differential(): void {
  const chair: ReturnType<typeof AutoMovieArchetypeWheelchair.create> =
    AutoMovieArchetypeWheelchair.create({
      kind: "selfPropelled",
    });
  const sheet: IAutoMovieVehicleDifferential<AutoMovieArchetypeWheelchair.Affordance> =
    AutoMovieArchetypeWheelchair.vehicle(chair);
  const left: IAutoMovieVector3 =
    chair.affordance("leftSpin").frame.translation;
  const right: IAutoMovieVector3 =
    chair.affordance("rightSpin").frame.translation;
  TestValidator.predicate(
    "the sheet rolls the drawn rear spins from the rear axle's line",
    sheet.rear === -left.z &&
      sheet.wheels.length === 2 &&
      sheet.wheels.every(
        (wheel: IAutoMovieVehicle.IWheel<string>): boolean =>
          wheel.radius === chair.dimensions.wheelDiameter! / 2,
      ) &&
      sheet.wheels
        .map((wheel: IAutoMovieVehicle.IWheel<string>): string => wheel.spin)
        .join() === "leftSpin,rightSpin",
  );

  const planned: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.timed([
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 0.15, z: 1 },
      { time: 2, x: 0.6, z: 2 },
      { time: 3, x: 1.35, z: 3 },
    ]);
  if (!planned.success) throw new Error(planned.reason);
  const driven: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.drive({
      entity: AutoMovieEngineEntity.fromModel(chair),
      vehicle: sheet,
      trajectory: planned.plan,
    });
  if (!driven.success) throw new Error(driven.reason);
  const plan: IAutoMovieMotionEntityPlan<string> = driven.plan;
  const track: number = left.x - right.x;
  const before: number = heading(plan.pose(0));
  for (const seconds of [2.7, 0.17, 1.5, 0.17]) {
    const pose: IAutoMovieMotionPose<string> = plan.pose(seconds);
    const swept: number = heading(pose) - before;
    const degrees: number =
      (track * swept * 360) / (Math.PI * chair.dimensions.wheelDiameter!);
    TestValidator.predicate(
      `the wheelchair's wheels differ by its swept heading at ${seconds}`,
      nclose(
        wrapped(pose.travels.rightSpin! - pose.travels.leftSpin!),
        wrapped(degrees),
        1e-6,
      ),
    );
  }
}

/** The heading of a pose's forward axis, radians, positive to the left. */
function heading(pose: IAutoMovieMotionPose<string>): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    pose.root.rotation,
    { x: 0, y: 0, z: 1 },
  );
  return Math.atan2(forward.x, forward.z);
}

/** Wrap a material degree measurement into the articulation range. */
function wrapped(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}
