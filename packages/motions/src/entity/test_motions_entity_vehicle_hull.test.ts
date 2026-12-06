import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * `AutoMovieMotionVehicle.drive` rows a hull through World Rowing's stroke
 * cycle at a stroke rate its speed sets, and floats it on its surface.
 *
 * Scenarios:
 *
 * 1. Each whole stroke of distance is a `catch<k>` instant, where the oars are at
 *    the catch angle with the blades at the surface.
 * 2. Halfway through the drive, at the rhythm's share `0.0084 r + 0.251` of the
 *    stroke with `r = 60 v / 3` held in [26, 36.5], the oars are halfway
 *    through the arc with the blades at working depth (lift 0).
 * 3. The stroke cycle has turned once per stroke of distance.
 * 4. On a level surface 0.2 m up, the hull's sample points' centroid floats at
 *    that height, level, and its root has no closed-form rate.
 * 5. Through the drive the blade is covered (lift 0) and square wherever the sweep
 *    lies between the catch slip and the release slip; halfway through the
 *    recovery it is clear and feathered flat; at each catch it is square.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hull's stroke cycle, catches, rhythm, slips and feathering, and its float on a surface.
 * @evidence contracts/development/testing.md#behavioral-verification Rows real trajectories through `AutoMovieMotionVehicle.drive` and reads only the oar link values, the root, the cycle and the instants.
 * @evidence contracts/development/testing.md#independent-expectations The catch at each whole stroke, the drive share `0.0084 r + 0.251` and the surface height come from World Rowing's cycle and Kleshnev's rhythm; a blade out of the water on the drive or square on the recovery fails them.
 */
export function test_motions_entity_vehicle_hull(): void {
  const { entity, vehicle } = vehicleEntities.boat();
  const trajectory: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 31 }],
    cruise: 2,
    acceleration: 1,
    deceleration: 1,
  });
  const ride: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory,
  });

  // 1. The catches.
  const catches: IAutoMovieMotionEntityPlan.IInstant[] = ride.instants.filter(
    (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
      instant.name.startsWith("catch"),
  );
  TestValidator.equals("one catch per stroke", catches.length, 10);
  catches.forEach(
    (instant: IAutoMovieMotionEntityPlan.IInstant, i: number): void => {
      TestValidator.equals(
        `catch ${i + 1} name`,
        instant.name,
        `catch${i + 1}`,
      );
      TestValidator.predicate(
        `catch ${i + 1} at its distance`,
        nclose(trajectory.at(instant.time).distance, 3 * (i + 1), 1e-6),
      );
      const travels: IAutoMovieMotionPose<vehicleEntities.BoatLink>["travels"] =
        ride.pose(instant.time).travels;
      TestValidator.predicate(
        `oars at the catch ${i + 1}`,
        nclose(travels.leftOarlock!, 62, 1e-4) &&
          nclose(travels.rightOar!, 5, 1e-4),
      );
    },
  );

  // 2. Halfway through a cruising drive.
  const rate: number = Math.min(Math.max((60 * 2) / 3, 26), 36.5);
  const share: number = 0.0084 * rate + 0.251;
  const halfway: number = trajectory.when(12 + 3 * (share / 2));
  const middle: IAutoMovieMotionPose<vehicleEntities.BoatLink>["travels"] =
    ride.pose(halfway).travels;
  TestValidator.predicate(
    "halfway through the drive",
    nclose(middle.leftOarlock!, 62 - 92 / 2, 1e-6) &&
      nclose(middle.leftOar!, 0, 1e-6),
  );

  // 5. Blade work through a cruising stroke.
  for (let p: number = 0; p < 1; p += 0.01) {
    const travels: IAutoMovieMotionPose<vehicleEntities.BoatLink>["travels"] =
      ride.pose(trajectory.when(12 + 3 * p)).travels;
    const sweep: number = travels.leftOarlock!;
    if (p < share && sweep <= 62 - 8 && sweep >= -30 + 15)
      TestValidator.predicate(
        `blade covered and square at ${p.toFixed(2)}`,
        nclose(travels.leftOar!, 0, 1e-9) && travels.leftBlade === 0,
      );
  }
  const recovering: IAutoMovieMotionPose<vehicleEntities.BoatLink>["travels"] =
    ride.pose(trajectory.when(12 + 3 * (share + (1 - share) / 2))).travels;
  TestValidator.predicate(
    "clear and feathered halfway through the recovery",
    nclose(recovering.rightOar!, 12, 1e-9) &&
      nclose(recovering.rightBlade!, 90, 1e-9),
  );
  for (const instant of catches)
    TestValidator.predicate(
      `square at ${instant.name}`,
      nclose(ride.pose(instant.time).travels.leftBlade!, 0, 1e-3),
    );

  // 3. The stroke cycle.
  const stroke: IAutoMovieMotionCycle = ride.cycles.find(
    (cycle: IAutoMovieMotionCycle): boolean => cycle.name === "stroke",
  )!;
  TestValidator.equals("ten strokes", stroke.count(trajectory.end), 10);

  // 4. Floating on a level surface.
  const surface: IAutoMovieMotionGround = { height: (): number => 0.2 };
  const floating: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory,
    surface: (): IAutoMovieMotionGround => surface,
  });
  const root: IAutoMovieRigidTransform = floating.pose(halfway).root;
  TestValidator.predicate(
    "floats level at the surface",
    nclose(root.position.y, 0.2, 1e-9) &&
      nclose(Math.abs(root.rotation.w), 1, 1e-9),
  );
  TestValidator.equals(
    "a floated root has no closed rate",
    floating.rate(halfway),
    null,
  );
}

/* Plan a ride, failing the case on a refusal. */
function drive(
  props: IAutoMovieMotionVehicleDrive.IProps<vehicleEntities.BoatLink>,
): IAutoMovieMotionEntityPlan<vehicleEntities.BoatLink> {
  const result: IAutoMovieMotionVehicleDrive.IResult<vehicleEntities.BoatLink> =
    AutoMovieMotionVehicle.drive(props);
  if (!result.success)
    throw new Error(`the ride is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}
