import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * A later car bears on a released tyre rut in the earlier drive's history.
 *
 * Scenarios:
 * 1. At two film seconds the left tyres bear in the 12 mm rut and the right
 *    tyres bear on the road. The chassis and displayed axles roll with them.
 * 2. The car levels after leaving the rut and on the rigid control road.
 *    Replaying a rut frame leaves the original drive pose read count at one.
 * 3. A later drive with no tyre supports refuses the fit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the prior released contact, later support pose, rigid comparison, replay and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Passes the public imprint history to the public vehicle drive and measures its placed wheels through the entity reader.
 * @evidence contracts/development/testing.md#independent-expectations Pressure over the authored rectangle sets the rut depth. The four support heights independently give the mean root height, across-track axle direction and lowest tread heights.
 */
export function test_motions_entity_vehicle_settled_rut(): void {
  type Link = vehicleEntities.CarLink;
  const { entity, vehicle } = vehicleEntities.car();
  const ground: IAutoMovieMotionGround = { height: (): number => 0 };
  const halfTrack: number = vehicleEntities.TRACK / 2;
  const halfWheelbase: number = vehicleEntities.WHEELBASE / 2;
  const earlier = AutoMovieMotionVehicle.drive({
    entity,
    vehicle,
    trajectory: vehicleEntities.plan({
      start: { x: 0, z: 0.75 + halfWheelbase, heading: 0 },
      legs: [{ kind: "straight", length: 6 }],
      cruise: 2,
      startSpeed: 2,
      endSpeed: 2,
      time: 2,
    }),
  });
  if (!earlier.success) throw new Error(earlier.reason);
  let earlierPoseReads: number = 0;
  const imprint: AutoMovieMotionVehicle.IImprint<Link> = {
    plan: {
      ...earlier.plan,
      pose(t: number): IAutoMovieMotionPose<Link> {
        ++earlierPoseReads;
        return earlier.plan.pose(t);
      },
    },
    vehicle,
    ground,
    material: {
      compliance: 0.00001,
      depth: 0.02,
      compression: 1,
      repose: 45,
      spacing: 0.25,
    },
    contacts: [
      {
        wheel: "rearLeftSpin",
        start: 2,
        end: 4.25,
        load: 6000,
        outline: [
          { x: 0.25, y: 0, z: 0.5 },
          { x: 1.25, y: 0, z: 0.5 },
          { x: 1.25, y: 0, z: 5.5 },
          { x: 0.25, y: 0, z: 5.5 },
        ],
      },
    ],
  };
  const rut = AutoMovieMotionVehicle.imprint(imprint);
  if (!rut.success) throw new Error(`${rut.axis}: ${rut.fix}`);
  const rigid = AutoMovieMotionVehicle.imprint({
    ...imprint,
    material: { ...imprint.material, compliance: 0 },
  });
  if (!rigid.success) throw new Error(`${rigid.axis}: ${rigid.fix}`);

  // 6000 N over 5 square metres at 10 micrometres per pascal.
  const depth: number = 0.012;
  TestValidator.predicate(
    "the prior track retains its depth after release",
    rut.value.sunk(0)(4.25) === 0 &&
      nclose(rut.value.at(10).height(halfTrack, 3), -depth, 1e-12),
  );

  const sprung = vehicleEntities.car({
    pitch: { frequency: 1.5, damping: 1, gradient: 2 },
    roll: { frequency: 1.5, damping: 1, gradient: 4 },
    heave: { frequency: 1.5, damping: 1 },
  });
  const following = {
    entity: { ...sprung.entity, id: "following-car" },
    vehicle: sprung.vehicle,
    trajectory: vehicleEntities.plan({
      start: { x: 0, z: 3, heading: 0 },
      legs: [{ kind: "straight", length: 5 }],
      cruise: 2,
      startSpeed: 2,
      endSpeed: 2,
      time: 10,
    }),
    surface: rut.value.at,
  };
  const bearing = AutoMovieMotionVehicle.drive(following);
  if (!bearing.success) throw new Error(bearing.reason);
  const level = AutoMovieMotionVehicle.drive({
    ...following,
    surface: rigid.value.at,
  });
  if (!level.success) throw new Error(level.reason);

  const wheels = [
    "frontLeftSpin",
    "rearLeftSpin",
    "frontRightSpin",
    "rearRightSpin",
  ] as const;
  const place = AutoMovieEngineEntity.prepare(following.entity).links!(wheels);
  check("first rut read", bearing.plan, 10.25, 3.5, depth);
  check("after the exit", bearing.plan, 12, 7, 0);
  check("earlier rut read", bearing.plan, 10, 3, depth);
  check("replayed rut read", bearing.plan, 10.25, 3.5, depth);
  check("rigid road", level.plan, 10.25, 3.5, 0);

  const unsupported = AutoMovieMotionVehicle.drive({
    ...following,
    vehicle: { ...following.vehicle, wheels: [] },
  });
  TestValidator.predicate(
    "the rutted road cannot carry a car with no tyre supports",
    !unsupported.success && unsupported.axis === "vehicle.samples",
  );
  TestValidator.equals(
    "the original press reads its drive once",
    earlierPoseReads,
    1,
  );

  function check(
    caseName: string,
    plan: IAutoMovieMotionEntityPlan<Link>,
    t: number,
    z: number,
    sink: number,
  ): void {
    const pose: IAutoMovieMotionPose<Link> = plan.pose(t);
    TestValidator.predicate(
      `${caseName} chassis follows the mean support height`,
      vclose(pose.root.position, { x: 0, y: -sink / 2, z }, 1e-10),
    );
    const span: number = Math.hypot(2 * halfTrack, sink);
    const across: IAutoMovieVector3 = {
      x: (2 * halfTrack) / span,
      y: -sink / span,
      z: 0,
    };
    const frames = place(pose);
    for (const [i, wheel] of wheels.entries()) {
      const frame = frames[wheel]!;
      const axle: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        { x: 1, y: 0, z: 0 },
      );
      const treadY: number =
        frame.position.y - vehicleEntities.RADIUS * Math.hypot(axle.x, axle.z);
      TestValidator.predicate(
        `${caseName} ${wheel} axle and tread match the road`,
        vclose(axle, across, 1e-10) &&
          nclose(treadY, i < 2 ? -sink : 0, AutoMovieEngineFilmTolerance.RIGID),
      );
    }
  }
}
