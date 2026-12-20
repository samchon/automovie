import { AutoMovieCoreEntity, AutoMovieCoreMotionTrajectoryPlanner } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeCar } from "@automovie/archetypes";

import type {
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionTransformTrack,
  IAutoMovieMotionVehicleCourseBinding,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionCompiler } from "@automovie/motions";
import { assert, test } from "vitest";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playgroundVehicleTrajectory } from "./playgroundVehicleTrajectory";

/** Rotate about the hinge. Linear interpolation of the handle itself cuts the corner. */
function door(hinge: IAutoMovieVector3): IAutoMovieMotionDefinition {
  return {
    name: "boarding",
    parameters: [
      { name: "car", type: "ackermannVehicle" }, { name: "road", type: "vehicleCourse" },
      { name: "capture", type: "seconds" }, { name: "start", type: "seconds" },
      { name: "open", type: "seconds" },
    ],
    commands: [
      { type: "solve", source: "drive", law: { type: "ackermannDrive", vehicle: "car", course: "road" } },
      {
        type: "capture", source: "await boarding", movement: 0,
        instant: "capture", start: "start", end: "open",
        channel: { type: "transform", entity: "car", name: "root", fromFrame: "body", toFrame: "world" },
      },
      {
        type: "curve", source: "swing", start: "start", end: "open", shape: "linear",
        keys: {
          type: "transform",
          channel: { type: "transform", entity: "car", name: "driverDoor", fromFrame: "leaf", toFrame: "body" },
          from: { position: hinge, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          // The driver's door opens 45 degrees around the negative Y axis.
          to: { position: hinge, rotation: { x: 0, y: -Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) } },
        },
      },
      { type: "composeFrame", source: "held car and swinging door", parent: 1, local: 2 },
    ],
    outputs: [3],
  };
}

test("boarding holds the sedan at its cue while the driver door carries the handle", (): void => {
  const built: ReturnType<typeof AutoMovieArchetypeCar.create> =
    AutoMovieArchetypeCar.create({ kind: "sedan" }, 42);
  if (!built.success) assert.fail(built.errors[0]!.reason);
  const car: Parameters<typeof AutoMovieArchetypeCar.vehicle>[0] = built.value;
  const hinge: IAutoMovieVector3 = car.affordance("driverDoor").frame.translation;
  const handle: IAutoMovieVector3 = car.affordance("driverDoorHandle").frame.translation;
  const arm: IAutoMovieVector3 = {
    x: handle.x - hinge.x, y: handle.y - hinge.y, z: handle.z - hinge.z,
  };
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [door(hinge)] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const plan: IAutoMovieMotionPlan = compiled.value;
  const vehicle: IAutoMovieMotionAckermannVehicleBinding = {
    type: "ackermannVehicle", name: "car", generation: 1,
    value: { entity: AutoMovieCoreEntity.fromModel(car), vehicle: AutoMovieArchetypeCar.vehicle(car) },
  };
  function capture(road: IAutoMovieMotionVehicleCourseBinding, instant: number, open: number): IAutoMovieMotionTransformTrack {
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([
      vehicle, road,
      { type: "seconds", name: "capture", value: instant },
      { type: "seconds", name: "start", value: 0 },
      { type: "seconds", name: "open", value: open },
    ]);
    if (!bound.success) assert.fail(bound.errors[0]!.reason);
    const frame: IAutoMovieMotionOutput = bound.value[0]!;
    if (frame.type !== "frame" || !frame.value.success) assert.fail("Expected the admitted door frame");
    return frame.value.value;
  }
  let first: IAutoMovieMotionTransformTrack | undefined;
  for (const [generation, x, open] of [[1, 2, 2], [2, -4, 4]] as const) {
    const object: IPlaygroundComposition.IObject = {
      subject: "car", producer: "createCar", kind: "sedan", x, z: 3, yaw: 90,
      trajectory: {
        at: [{ of: "drv:getIn", event: "end" }],
        legs: [{ kind: "straight", length: 8 }], cruise: 2, acceleration: 1, deceleration: 1,
      },
      joints: { driverDoor: [{ seconds: 0, value: 0 }, { seconds: open, value: 45 }] },
    };
    const waiting: ReturnType<typeof playgroundVehicleTrajectory> = playgroundVehicleTrajectory(object, car);
    if (!waiting.success || waiting.value === null) assert.fail("The ride should await its cue");
    assert.isUndefined(waiting.value.begins);
    assert.deepEqual(waiting.value.instants, []);
    const placed: ReturnType<typeof playgroundVehicleTrajectory> = playgroundVehicleTrajectory({
      ...object, trajectory: { ...object.trajectory!, at: 0 },
    }, car);
    if (!placed.success || placed.value === null) assert.fail("The placed ride should depart");
    const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
      start: { x, z: 3, heading: 90 }, legs: [{ kind: "straight", length: 8 }],
      cruise: 2, acceleration: 1, deceleration: 1,
    });
    if (!route.success) assert.fail(route.errors[0]!.reason);
    const road: IAutoMovieMotionVehicleCourseBinding = {
      type: "vehicleCourse", name: "road", generation, value: { trajectory: route.value },
    };
    const held: IAutoMovieMotionTransformTrack = capture(road, 0, open);
    first ??= held;
    const delayed: IAutoMovieMotionTransformTrack = capture(road, 1, open);
    // From rest at 1 m/s², the placed car advances half a metre in its first second.
    assert.closeTo(placed.value.placement(1).position.x, x + 0.5, 1e-12);
    assert.closeTo(delayed.at(0).position.x - held.at(0).position.x, 0.5, 1e-12);
    for (const time of [open + 1, 0, open / 4, open, open / 2, 0, open / 4]) {
      const pose: IAutoMovieRigidTransform = held.at(time);
      const offset: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(pose.rotation, arm);
      // World yaw is +90 degrees minus the opening angle. The fixed pivot
      // maps (x, z) to (z, -x) before adding the parked translation.
      const yaw: number = Math.PI / 2 - Math.min(1, time / open) * Math.PI / 4;
      const expected: IAutoMovieVector3 = {
        x: x + hinge.z + Math.cos(yaw) * arm.x + Math.sin(yaw) * arm.z,
        y: handle.y,
        z: 3 - hinge.x - Math.sin(yaw) * arm.x + Math.cos(yaw) * arm.z,
      };
      const direct: IAutoMovieVector3 = waiting.value.contact("driverDoorHandle")(time, {}).translation;
      assert.closeTo(waiting.value.placement(time).position.x, x, 1e-12);
      for (const axis of ["x", "y", "z"] as const) {
        assert.closeTo(direct[axis], expected[axis], 1e-12);
        assert.closeTo(pose.position[axis] + offset[axis], expected[axis], 1e-12);
      }
    }
  }
  assert.closeTo(first!.at(2).position.x, 2 + hinge.z, 1e-12);
});
