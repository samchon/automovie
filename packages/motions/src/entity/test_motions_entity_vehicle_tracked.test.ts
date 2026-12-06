import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicleTracked,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * Drive a small tracked camera carrier through public vehicle and entity
 * playback. Its rectangular belt has two shoes, two one-metre vertical sides and
 * two two-metre horizontal sides.
 *
 * Scenarios:
 *
 * 1. The shoes start at their authored stations, wind forward over the top
 *    and hold a ground shoe fixed while the chassis passes above it.
 * 2. Reversing winds both shoes backward. Advancing a full loop reaches the
 *    starting material frame, independent of playback read order.
 * 3. On a level bend the wheels turn by the inside and outside arc lengths,
 *    and the displayed shoes occupy different stations on their belts.
 * 4. The root retains the authored height and orientation. A fixed shoe
 *    receives a refusal at the exact entrance field.
 * 5. The two belts share the root read and five quadrature reads. At held
 *    endpoints both belts use the prepared data and the root read alone.
 * 6. A turn tighter than half the belt spacing winds the inside belt backward
 *    while its cycle counts the positive distance covered.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the displayed geometry, track direction, bend distances, seeking and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Drives prepared trajectories through the public vehicle and articulated entity paths.
 * @evidence contracts/development/testing.md#independent-expectations Uses the six-metre loop, a fixed ground point and the separate signed and covered arc lengths as geometric oracles.
 */
export function test_motions_entity_vehicle_tracked(): void {
  const { entity, vehicle }: IFixture = fixture();
  const placed: IAutoMovieEntity.IPrepared = AutoMovieEngineEntity.prepare(
    entity,
  );
  const route: Omit<IAutoMovieMotionTrajectory.ITrajectory, "legs"> = {
    start: { x: 0, z: 0, heading: 0 },
    time: 2,
    cruise: 2,
    acceleration: 2,
    deceleration: 2,
  };
  const straight: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    ...route,
    legs: [{ kind: "straight", length: 7 }],
  });
  const forward: IAutoMovieMotionEntityPlan = drive(straight);
  const first = placed.pose(forward.pose(forward.start)).links;
  TestValidator.predicate(
    "rest shoe stations",
    vclose(first.leftUpper!.position, { x: 1, y: 1, z: -1 }) &&
      vclose(first.leftLower!.position, { x: 1, y: 0, z: 1 }) &&
      vclose(first.rightUpper!.position, { x: -1, y: 1, z: -1 }) &&
      vclose(first.rightLower!.position, { x: -1, y: 0, z: 1 }),
  );
  const half: number = straight.when(0.5);
  const rolled = placed.pose(forward.pose(half)).links;
  TestValidator.predicate(
    "upper travels ahead and lower shoe holds the ground",
    vclose(rolled.leftUpper!.position, { x: 1, y: 1, z: 0 }) &&
      vclose(rolled.rightUpper!.position, { x: -1, y: 1, z: 0 }) &&
      vclose(rolled.leftLower!.position, first.leftLower!.position) &&
      vclose(rolled.rightLower!.position, first.rightLower!.position),
  );
  const corner: IAutoMovieRigidTransform = local(
    forward,
    straight.when(2.25),
    "leftUpper",
  );
  TestValidator.predicate(
    "shoe winds down around the leading corner",
    vclose(corner.position, { x: 1, y: 0.75, z: 1 }) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(corner.rotation, FORWARD), {
        x: 0,
        y: -1,
        z: 0,
      }),
  );
  const unwrapped: IAutoMovieRigidTransform = local(forward, half, "leftUpper");
  const wrapped: IAutoMovieRigidTransform = local(
    forward,
    straight.when(6.5),
    "leftUpper",
  );
  TestValidator.predicate(
    "a whole belt loop returns the shoe to the same material frame",
    vclose(wrapped.position, unwrapped.position) &&
      qclose(wrapped.rotation, unwrapped.rotation),
  );
  const pose: IAutoMovieMotionPose = forward.pose(half);
  forward.pose(forward.end);
  forward.pose(forward.start - 1);
  TestValidator.equals("reverse seek", forward.pose(half), pose);

  const backing: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    ...route,
    legs: [{ kind: "straight", length: 3, reverse: true }],
  });
  const reverse: IAutoMovieMotionEntityPlan = drive(backing);
  const before: IAutoMovieRigidTransform = local(
    reverse,
    backing.when(0.5),
    "leftUpper",
  );
  TestValidator.predicate(
    "reverse travel winds the shoe onto the rear vertical",
    vclose(before.position, { x: 1, y: 0.5, z: -1 }) &&
      nclose(reverse.pose(backing.when(0.5)).travels.leftSpin!, -180 / Math.PI),
  );

  const arc: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    ...route,
    legs: [{ kind: "turn", angle: 90, radius: 2 }],
  });
  let reads: number = 0;
  const bend: IAutoMovieMotionEntityPlan = drive({
    ...arc,
    at(t: number): IAutoMovieMotionTrajectory.IState {
      ++reads;
      return arc.at(t);
    },
  });
  const start: number = arc.knots[0]!;
  const partial: number = start + (arc.knots[1]! - start) / 8;
  for (const [t, expected] of [
    [partial, 6],
    [bend.end + 1, 1],
    [start - 1, 1],
    [partial, 6],
  ] as const) {
    reads = 0;
    bend.pose(t);
    TestValidator.equals("shared belt reads at " + t, reads, expected);
  }
  const moving: IAutoMovieMotionPose = bend.pose(partial);
  const degrees: number = (arc.at(partial).distance * 180) / Math.PI;
  TestValidator.predicate(
    "partial bend applies each belt's own arc before the prefix ends",
    nclose(moving.travels.leftSpin!, degrees) &&
      nclose(moving.travels.rightSpin!, (-3 * degrees) / 2),
  );
  const end: IAutoMovieMotionPose = bend.pose(bend.end);
  const leftRun: number = Math.PI / 2;
  const rightRun: number = (3 * Math.PI) / 2;
  const leftCycle: IAutoMovieMotionCycle = bend.cycles.find(
    ({ name }: IAutoMovieMotionCycle): boolean => name === "spin:leftSpin",
  )!;
  const rightCycle: IAutoMovieMotionCycle = bend.cycles.find(
    ({ name }: IAutoMovieMotionCycle): boolean => name === "spin:rightSpin",
  )!;
  TestValidator.predicate(
    "wheel cycle phase counts the travel of its own belt",
    nclose(leftCycle.phase(bend.end), 0.5) &&
      nclose(rightCycle.phase(bend.end), 0.75),
  );
  TestValidator.predicate(
    "one belt travel drives both the shoe and its wheel radius",
    nclose(end.travels.leftSpin!, 180) &&
      nclose(end.travels.rightSpin!, -270) &&
      vclose(local(bend, bend.end, "leftUpper").position, {
        x: 1,
        y: 1,
        z: leftRun - 1,
      }) &&
      vclose(local(bend, bend.end, "rightUpper").position, {
        x: -1,
        y: 0,
        z: 4 - rightRun,
      }),
  );
  TestValidator.predicate(
    "the authored radius and heading place the chassis",
    vclose(end.root.position, { x: 2, y: 0, z: 2 }) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(end.root.rotation, FORWARD), X),
  );

  const tight: IAutoMovieMotionEntityPlan = drive(
    vehicleEntities.plan({
      ...route,
      legs: [{ kind: "turn", angle: 90, radius: 0.5 }],
    }),
  );
  const tightCycle: IAutoMovieMotionCycle = tight.cycles.find(
    ({ name }: IAutoMovieMotionCycle): boolean => name === "spin:leftSpin",
  )!;
  TestValidator.predicate(
    "the inside belt rolls backward but covers a quarter wheel turn",
    nclose(tight.pose(tight.end).travels.leftSpin!, -90) &&
      nclose(tightCycle.phase(tight.end), 0.25),
  );

  const slope: IAutoMovieMotionEntityPlan = drive(
    vehicleEntities.plan({
      ...route,
      legs: [{ kind: "straight", length: 3, rise: 1 }],
    }),
  );
  const climbed: IAutoMovieRigidTransform = slope.pose(slope.end).root;
  TestValidator.predicate(
    "the authored rise places and pitches the chassis",
    vclose(climbed.position, { x: 0, y: 1, z: 3 }) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(climbed.rotation, FORWARD), {
        x: 0,
        y: 1 / Math.sqrt(10),
        z: 3 / Math.sqrt(10),
      }),
  );
  const refused = AutoMovieMotionVehicle.drive({
    entity,
    trajectory: straight,
    vehicle: {
      ...vehicle,
      belts: [{ ...vehicle.belts[0], shoes: ["body"] }, vehicle.belts[1]],
    },
  });
  TestValidator.predicate(
    "fixed shoe refusal at its authored field",
    !refused.success && refused.axis === "vehicle.belts[0].shoes[0]",
  );

  function drive(
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionEntityPlan {
    const result = AutoMovieMotionVehicle.drive({
      trajectory,
      entity,
      vehicle,
    });
    if (!result.success) throw new Error(result.axis + ": " + result.reason);
    return result.plan;
  }
  function local(
    plan: IAutoMovieMotionEntityPlan,
    t: number,
    link: string,
  ): IAutoMovieRigidTransform {
    return placed.pose({
      ...plan.pose(t),
      root: { position: ORIGIN.translation, rotation: ORIGIN.rotation },
    }).links[link]!;
  }
}

interface IFixture {
  entity: IAutoMovieEntity;
  vehicle: IAutoMovieVehicleTracked;
}

function fixture(): IFixture {
  const bones: IAutoMovieArticulatedRig.IBone[] = [
    { bone: "body", parent: null, rest: ORIGIN, joint: { type: "fixed" } },
  ];
  const slide = (axis: IAutoMovieVector3): IAutoMovieJoint => ({
    type: "prismatic",
    axis,
    limit: { type: "range", min: -2, max: 2 },
  });
  const belt = (side: string, x: number): IAutoMovieVehicleTracked.IBelt => {
    const axis: IAutoMovieVector3 = { x, y: 0, z: 0 };
    const spin: IAutoMovieJoint = { type: "continuous", axis };
    bones.push({
      bone: side + "Spin",
      parent: "body",
      rest: at(x, 0.5, 0),
      joint: spin,
    });
    const shoes: string[] = [side + "Upper", side + "Lower"];
    for (const [i, shoe] of shoes.entries()) {
      const rest: IAutoMovieTransform = i === 0 ? at(x, 1, -1) : at(x, 0, 1);
      if (i !== 0) rest.rotation = { x: 1, y: 0, z: 0, w: 0 };
      bones.push(
        { bone: shoe + "Y", parent: "body", rest: ORIGIN, joint: slide(Y) },
        {
          bone: shoe + "Z",
          parent: shoe + "Y",
          rest: ORIGIN,
          joint: slide(FORWARD),
        },
        { bone: shoe, parent: shoe + "Z", rest, joint: spin },
      );
    }
    return {
      shoes,
      path: [
        { x, y: 1, z: -1 },
        { x, y: 1, z: 1 },
        { x, y: 0, z: 1 },
        { x, y: 0, z: -1 },
      ],
    };
  };
  const belts = [belt("left", 1), belt("right", -1)] as const;
  return {
    entity: {
      id: "camera-crawler",
      profile: null,
      rig: { id: "camera-crawler-rig", bones },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    },
    vehicle: {
      type: "tracked",
      rear: 0,
      track: 2,
      belts,
      wheels: [
        { spin: "leftSpin", radius: 0.5 },
        { spin: "rightSpin", radius: 1 },
      ],
    },
  };
}

function at(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

const ORIGIN: IAutoMovieTransform = at(0, 0, 0);
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
