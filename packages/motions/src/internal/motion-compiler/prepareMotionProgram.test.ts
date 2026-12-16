import type {
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionCase,
  IAutoMovieMotionCycle,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFlightLaunchBinding,
  IAutoMovieMotionFlightPlaneBinding,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionVehicleCourseBinding,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { vehicleEntities } from "../test/motions/vehicleEntities";
import { compileMotionProgram } from "./compileMotionProgram";
import type { IMotionTraceEvent } from "./trace/IMotionTraceEvent";

const drop: IAutoMovieMotionCall = {
  type: "call", source: "drop",
  bindings: [
    { type: "input", source: "ball", target: "release" },
    { type: "input", source: "floor", target: "surface" },
  ],
  definition: {
    name: "contact", outputs: [1],
    parameters: [{ type: "flightLaunch", name: "release" }, { type: "flightPlane", name: "surface" }],
    commands: [
      { type: "solve", source: "launch", law: { type: "flightLaunch", launch: "release" } },
      { type: "solve", source: "meet", law: { type: "flightImpact", flight: 0, plane: "surface" } },
    ],
  },
};
const root: IAutoMovieMotionDefinition = {
  name: "two drops beside a car", outputs: [0, 1, 2],
  parameters: [
    { type: "ackermannVehicle", name: "car" }, { type: "vehicleCourse", name: "road" },
    { type: "flightLaunch", name: "ball" }, { type: "flightPlane", name: "floor" },
  ],
  commands: [
    { type: "solve", source: "drive", law: { type: "ackermannDrive", vehicle: "car", course: "road" } },
    drop, drop,
  ],
};

function road(radius: number): IAutoMovieMotionVehicleCourseBinding {
  return {
    type: "vehicleCourse", name: "road", generation: 0, value: { trajectory: vehicleEntities.plan({
      start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "turn", radius, angle: 90 }],
      cruise: 2, acceleration: 1, deceleration: 1,
    }) },
  };
}

function prepare(hits: string[]): IAutoMovieMotionPlan {
  const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [root] },
    (event: IMotionTraceEvent): void => {
      if (event.type === "shared") hits.push(event.execution.path.join("."));
    });
  assert.ok(compiled.success);
  return compiled.value;
}

/** Compare public records and independently sample readers, including both held ends. */
function observe(outputs: readonly IAutoMovieMotionOutput[]): unknown {
  const vehicle: IAutoMovieMotionOutput = outputs[0]!;
  assert.ok(vehicle.type === "ackermannDrive" && vehicle.value.success);
  const plan: IAutoMovieMotionEntityPlan = vehicle.value.value;
  return {
    address: vehicle.occurrence, warnings: vehicle.value.warnings,
    start: plan.start, end: plan.end, instants: plan.instants,
    samples: [plan.end + 1, plan.start, plan.end, 0.5, -1, 0.5].map((t: number): unknown =>
      [plan.pose(t), plan.rate(t), plan.cycles.map((cycle: IAutoMovieMotionCycle): unknown =>
        [cycle.name, cycle.count(t), cycle.period(t), cycle.phase(t), cycle.footfalls(t)])]),
    contacts: outputs.slice(1),
  };
}

test("every reused generation agrees with an empty history across a refused sibling and a changed course", (): void => {
  const car: IAutoMovieMotionAckermannVehicleBinding = {
    type: "ackermannVehicle", name: "car", generation: 1, value: vehicleEntities.car(),
  };
  const ball: IAutoMovieMotionFlightLaunchBinding = {
    type: "flightLaunch", name: "ball", generation: 1,
    value: {
      origin: { x: 0, y: 1.5, z: 0 }, velocity: { x: 1, y: 0, z: 0 },
      gravity: { x: 0, y: -10, z: 0 }, radius: 0.25, scope: { start: 0, end: 1 },
    },
  };
  const floor: IAutoMovieMotionFlightPlaneBinding = {
    type: "flightPlane", name: "floor", generation: 1,
    value: {
      id: "court", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
    },
  };
  const rejected: IAutoMovieMotionFlightPlaneBinding =
    { ...floor, value: { ...floor.value, normal: { x: 0, y: 0, z: 0 } } };
  const hits: string[] = [];
  const retained: IAutoMovieMotionPlan = prepare(hits);
  const original: IAutoMovieMotionVehicleCourseBinding = road(12);
  const changed: IAutoMovieMotionVehicleCourseBinding = road(14);
  const repeat: readonly string[] = ["1.0", "1.1", "2.0", "2.1"];
  function compare(
    course: IAutoMovieMotionVehicleCourseBinding,
    surface: IAutoMovieMotionFlightPlaneBinding,
    expected: readonly string[],
  ): void {
    hits.length = 0;
    const cold: string[] = [];
    const actual: ReturnType<typeof retained.bind> = retained.bind([car, course, ball, surface]);
    const fresh: ReturnType<typeof retained.bind> = prepare(cold).bind([car, course, ball, surface]);
    assert.ok(fresh.success && actual.success);
    assert.deepEqual(observe(actual.value), observe(fresh.value));
    assert.deepEqual(hits, expected);
    assert.deepEqual(cold, surface === floor ? ["2.0", "2.1"] : ["2.0"]);
    for (const [index, contact] of actual.value.slice(1).entries()) {
      assert.ok(contact.type === "flightImpact");
      assert.deepEqual(contact.occurrence.path, [index + 1, 1]);
      if (surface === floor) {
        assert.ok(contact.value.success && contact.value.value !== null);
        // 1.5 - 5 t² = 0.25 at t = 1/2.
        assert.equal(contact.value.value.time, 0.5);
      } else {
        assert.ok(!contact.value.success);
        assert.deepEqual(contact.value.errors[0]!.occurrence, contact.occurrence);
      }
    }
  }
  compare(original, floor, ["2.0", "2.1"]);
  compare(original, rejected, ["0", "1.0", "2.0"]);
  compare(changed, rejected, ["1.0", "2.0"]);
  compare(original, floor, ["0", ...repeat]);
  compare(changed, rejected, ["1.0", "2.0"]);
  compare(changed, floor, repeat);
  compare(changed, floor, ["0", ...repeat]);
  compare({ ...changed, generation: -0 }, floor, repeat);
  compare(changed, floor, repeat);
});

test.each([false, true])("recovering a refusal and delivering an event cannot commit a rejected generation, traced=%s",
  (traced: boolean): void => {
    const labels: string[] = ["accepted", "refused"];
    const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
      name: "ride and recover", parameters: [
        { name: "car", type: "ackermannVehicle" }, { name: "road", type: "vehicleCourse" },
        { name: "other", type: "vehicleCourse" }, { name: "cue", type: "seconds" },
      ],
      commands: [
        root.commands[0]!,
        { type: "solve", source: "second ride", law: { type: "ackermannDrive", vehicle: "car", course: "other" } },
        { type: "choice", source: "recover", selector: { type: "outcome", slot: 1 }, labels,
          cases: labels.map((label: string, index: number): IAutoMovieMotionCase => ({
            label, call: { type: "call", source: label, bindings: [], port: 0, definition: {
              name: label, parameters: [], outputs: [0], commands: [{
                type: "compute", source: "code", operator: "add",
                left: { type: "value", value: index }, right: { type: "value", value: 0 },
              }],
            } },
          })) },
        { type: "emit", source: "arrival", name: "arrival", instant: "cue" },
      ], outputs: [0, 2],
    }] }, traced ? (): void => {} : undefined);
    assert.ok(compiled.success);
    const plan: IAutoMovieMotionPlan = compiled.value;
    const car: IAutoMovieMotionAckermannVehicleBinding = {
      name: "car", type: "ackermannVehicle", generation: 1, value: vehicleEntities.car(),
    };
    const original: IAutoMovieMotionVehicleCourseBinding = road(12);
    const changed: IAutoMovieMotionVehicleCourseBinding = road(14);
    const bad: IAutoMovieMotionVehicleCourseBinding = road(1.5);
    const receivers: unknown[] = [];
    function deliver(this: unknown): void {
      "use strict";
      receivers.push(this);
      if (typeof this === "object" && this !== null) Reflect.set(this, "accepted", true);
    }
    function bind(course: IAutoMovieMotionVehicleCourseBinding, other: IAutoMovieMotionVehicleCourseBinding,
      listener?: () => void): IAutoMovieMotionEntityPlan {
      const bound: ReturnType<typeof plan.bind> = plan.bind([
        car, course, { ...other, name: "other" }, { type: "seconds", name: "cue", value: 0 },
      ], listener);
      assert.ok(bound.success);
      const ride: IAutoMovieMotionOutput = bound.value[0]!;
      assert.ok(ride.type === "ackermannDrive" && ride.value.success);
      assert.ok(bound.value[1]?.type === "scalar");
      assert.equal(bound.value[1].value, other === bad ? 1 : 0);
      return ride.value.value;
    }
    const first: IAutoMovieMotionEntityPlan = bind(original, original);
    bind(changed, bad, deliver);
    assert.deepEqual(receivers, [undefined]);
    assert.equal(bind(original, original), first);
    assert.throws((): IAutoMovieMotionEntityPlan => bind(changed, changed, (): never => {
      throw new Error("cancel");
    }), /cancel/);
    assert.equal(bind(original, original), first);
    let nested: IAutoMovieMotionEntityPlan | undefined;
    bind(original, original, (): void => { nested = bind(changed, changed); });
    assert.equal(bind(changed, changed), nested);
  });
