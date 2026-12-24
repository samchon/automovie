import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { GALLERY_STOCK } from "../../scenes/data/GALLERY_STOCK";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeCar } from "@automovie/archetypes";

import type {
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTransformTrack,
  IAutoMovieMotionVehicleCourseBinding,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert, test } from "vitest";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playMovement } from "./playMovement";
import { playgroundVehicleTrajectory } from "./playgroundVehicleTrajectory";

/** Rotate about the hinge. Linear interpolation of the handle itself cuts the corner. */
function door(hinge: IAutoMovieVector3): IAutoMovieMotionDefinition {
  const file = "gallery/src/playground/package/playgroundHeldDoor.test.ts";
  return {
    type: "program", id: "boarding", location: { file, line: 25, column: 5 },
    parameters: [
      { name: "car", type: "ackermannVehicle" }, { name: "road", type: "vehicleCourse" },
      { name: "capture", type: "seconds", clock: "film" },
      { name: "start", type: "seconds", clock: "film" },
      { name: "open", type: "seconds", clock: "film" },
    ],
    commands: [
      {
        type: "solve", id: "drive", source: "drive", location: { file, line: 34, column: 9 },
        law: { type: "ackermannDrive", vehicle: "car", course: "road" },
      },
      {
        type: "capture", id: "hold", source: "await boarding", movement: "drive",
        location: { file, line: 38, column: 9 },
        instant: "capture", start: "start", end: "open",
        channel: { type: "transform", entity: "car", name: "root", fromFrame: "body", toFrame: "world" },
      },
      {
        type: "curve", id: "swing", source: "swing", start: "start", end: "open", shape: "linear",
        location: { file, line: 44, column: 9 },
        keys: {
          type: "transform",
          channel: { type: "transform", entity: "car", name: "driverDoor", fromFrame: "leaf", toFrame: "body" },
          from: { position: hinge, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          // The driver's door opens 45 degrees around the negative Y axis.
          to: { position: hinge, rotation: { x: 0, y: -Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) } },
        },
      },
      {
        type: "composeFrame", id: "door", source: "held car and swinging door",
        location: { file, line: 56, column: 9 }, parent: "hold", local: "swing",
      },
    ],
    outputs: ["door"],
  };
}

test("boarding holds the sedan at its cue while the driver door carries the handle", ({ onTestFinished }): void => {
  const declaration = AutoMovieArchetypeCar.create({
    ...GALLERY_STOCK.sedan.params, kind: GALLERY_STOCK.sedan.kind, id: "car", location: playMovement.location,
  }, 42);
  const built = prepareGalleryModel(declaration);
  if (!built.success) assert.fail(built.errors[0]!.reason);
  const car = built.value;
  const hinge: IAutoMovieVector3 = car.affordance("driverDoor").frame.translation;
  const handle: IAutoMovieVector3 = car.affordance("driverDoorHandle").frame.translation;
  const arm: IAutoMovieVector3 = {
    x: handle.x - hinge.x, y: handle.y - hinge.y, z: handle.z - hinge.z,
  };
  const compiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const added = compiler.add(declaration);
  if (!added.success) assert.fail(added.errors[0]!.reason);
  const compiled = compiler.motion.author.program(door(hinge));
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const plan: IAutoMovieMotionPlan = compiled.value;
  const vehicle: IAutoMovieMotionAckermannVehicleBinding = {
    type: "ackermannVehicle", name: "car", model: playMovement.reference("car"),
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
  for (const [x, open] of [[2, 2], [-4, 4]] as const) {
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
    const road: IAutoMovieMotionVehicleCourseBinding = {
      type: "vehicleCourse", name: "road",
      trajectory: {
        start: { x, z: 3, heading: 90 }, legs: [{ kind: "straight", length: 8 }],
        cruise: 2, acceleration: 1, deceleration: 1,
      },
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
