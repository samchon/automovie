import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * Read the chassis yaw, countersteer and rear wheel lock on a straight course.
 */
export function test_motions_entity_vehicle_slides(): void {
  const trajectory = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 20 }],
    cruise: 2,
    startSpeed: 2,
    endSpeed: 2,
  });
  const props = {
    ...vehicleEntities.car(),
    trajectory,
    slide: {
      from: 4,
      to: 12,
      angle: 10,
      ramp: 2,
      friction: 1,
      peak: 15,
      front: 1,
    },
  };
  const drift = AutoMovieMotionVehicle.drift(props);
  const skid = AutoMovieMotionVehicle.skid(props);
  const turn = AutoMovieMotionVehicle.handbrakeTurn(props);
  if (!drift.success || !skid.success || !turn.success)
    throw new Error("slide refused");
  const at = trajectory.when(8);
  const ordinary = AutoMovieMotionVehicle.drive(props);
  const aligned = AutoMovieMotionVehicle.drift({
    ...props,
    slide: { ...props.slide, angle: 0 },
  });
  if (!ordinary.success || !aligned.success)
    throw new Error("aligned drive refused");
  TestValidator.equals(
    "zero slip pose",
    aligned.plan.pose(at),
    ordinary.plan.pose(at),
  );
  TestValidator.equals(
    "zero slip rate",
    aligned.plan.rate(at),
    ordinary.plan.rate(at),
  );
  const frame = turn.plan.pose(at);
  TestValidator.equals(
    "chassis yaw",
    nclose(frame.root.rotation.y, Math.sin(Math.PI / 36), 1e-10),
    true,
  );
  TestValidator.equals(
    "countersteer",
    nclose(frame.travels.column!, -10 * props.vehicle.ratio, 1e-9),
    true,
  );
  for (const result of [skid, turn]) {
    const entry = result.plan.pose(trajectory.when(4)).travels.rearRightSpin!;
    const exit = result.plan.pose(trajectory.when(12)).travels.rearRightSpin!;
    TestValidator.equals(
      "locked over interval",
      nclose(entry, exit, 1e-8),
      true,
    );
    TestValidator.equals(
      "rolling again",
      result.plan.pose(trajectory.when(14)).travels.rearRightSpin! > exit,
      true,
    );
  }
  TestValidator.equals(
    "drift rolls",
    drift.plan.pose(at).travels.rearRightSpin! > frame.travels.rearRightSpin!,
    true,
  );
  TestValidator.equals("straight skid", skid.plan.pose(at).travels.column, 0);
  TestValidator.equals("replay", turn.plan.pose(at), frame);
}
