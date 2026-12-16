import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMotionArgument,
  IAutoMovieMotionBinding,
  IAutoMovieMotionParameter,
  IAutoMovieMotionCapture,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgramError,
  IAutoMovieMotionTransformTrack,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { vehicleEntities } from "../test/motions/vehicleEntities";
import { compileMotionProgram } from "./compileMotionProgram";
import type { IMotionTraceEvent } from "./trace/IMotionTraceEvent";
import { captureMotionRoot } from "./captureMotionRoot";

const capture: IAutoMovieMotionCapture = {
  type: "capture", source: "vehicle waiting for its cue", movement: 0,
  instant: "opening", start: "first", end: "last",
  channel: { type: "transform", entity: "car", name: "root", fromFrame: "chassis", toFrame: "world" },
};

function definition(destination: string): IAutoMovieMotionDefinition {
  const rotation: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
  return {
    name: "held car with moving local control",
    parameters: [
      { name: "car", type: "ackermannVehicle" }, { name: "road", type: "vehicleCourse" },
      { name: "opening", type: "seconds" }, { name: "first", type: "seconds" },
      { name: "last", type: "seconds" }, { name: "closing", type: "seconds" },
    ],
    commands: [
      { type: "solve", source: "drive", law: { type: "ackermannDrive", vehicle: "car", course: "road" } },
      capture,
      {
        type: "curve", source: "local", start: "opening", end: "closing", shape: "linear",
        keys: {
          type: "transform",
          channel: { type: "transform", entity: "car", name: "control", fromFrame: "lever", toFrame: destination },
          from: { position: { x: 0, y: 0, z: 0 }, rotation },
          to: { position: { x: 0, y: 0, z: 4 }, rotation },
        },
      },
      { type: "composeFrame", source: "world control", parent: 1, local: 2 },
    ],
    outputs: [3],
  };
}

function inputs(radius: number): IAutoMovieMotionBinding[] {
  return [
    { type: "ackermannVehicle", name: "car", generation: 1, value: vehicleEntities.car() },
    { type: "vehicleCourse", name: "road", generation: radius, value: {
      trajectory: vehicleEntities.plan({
        start: { x: 2, z: 3, heading: 90 }, legs: [{ kind: "turn", radius, angle: 90 }],
        cruise: 2, acceleration: 1, deceleration: 1,
      }),
    } },
  ];
}

test("a held vehicle root carries a moving local control in parent-first order", (): void => {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [definition("chassis")] });
  assert.ok(compiled.success);
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([
    ...inputs(12),
    { type: "seconds", name: "opening", value: 0 }, { type: "seconds", name: "closing", value: 4 },
    { type: "seconds", name: "first", value: 1 }, { type: "seconds", name: "last", value: 3 },
  ]);
  assert.ok(bound.success);
  assert.equal(bound.value.length, 1);
  const result: IAutoMovieMotionOutput = bound.value[0]!;
  assert.ok(result.type === "frame" && result.value.success);
  const track: IAutoMovieMotionTransformTrack = result.value.value;
  assert.deepEqual([track.start, track.end, track.channel.fromFrame, track.channel.toFrame],
    [1, 3, "lever", "world"]);
  for (const [time, x] of [[4, 5], [1, 3], [2, 4], [0, 3], [3, 5], [2, 4]] as const) {
    const pose: IAutoMovieRigidTransform = track.at(time);
    // A +90 degree yaw maps +Z to +X. Yaw then local pitch gives
    // quaternion (1, 1, -1, 1)/2. Reversing the factors flips Z.
    assert.ok(vclose(pose.position, { x, y: 0, z: 3 }, 1e-12));
    const q: IAutoMovieQuaternion = pose.rotation;
    assert.ok(nclose(Math.abs((q.x + q.y - q.z + q.w) / 2), 1, 1e-12));
  }
  assert.throws((): IAutoMovieRigidTransform => track.at(NaN), RangeError);
});

test("a refused drive skips both clock groups and propagates the native finding", (): void => {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [definition("chassis")] });
  assert.ok(compiled.success);
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([
    ...inputs(1.5),
    { type: "seconds", name: "opening", get value(): never { throw new Error("No root can be captured."); } },
    { type: "seconds", name: "closing", get value(): never { throw new Error("No local track is needed."); } },
  ]);
  assert.ok(result.success);
  const frame: IAutoMovieMotionOutput = result.value[0]!;
  assert.ok(frame.type === "frame" && !frame.value.success);
  assert.ok(frame.value.errors.length > 0);
  assert.equal(frame.value.value, null);
});

test("a forwarded drive keeps a refusal through a child and never reads its inactive clock", (): void => {
  const base: IAutoMovieMotionDefinition = definition("chassis");
  const receiver: IAutoMovieMotionDefinition = {
    name: "capture",
    parameters: [{ type: "ackermannDrive", name: "ride" }, { type: "seconds", name: "cue" }],
    commands: [
      { type: "receive", kind: "ackermannDrive", source: "root", input: "ride" },
      { ...capture, instant: "cue", start: "cue", end: "cue" },
    ],
    outputs: [0, 1],
  };
  const root: IAutoMovieMotionDefinition = {
    ...base,
    commands: [
      base.commands[0]!,
      {
        type: "call", source: "pass",
        bindings: [{ type: "slot", target: "ride", slot: 0 }, { type: "input", source: "opening", target: "cue" }],
        definition: {
          name: "park", parameters: receiver.parameters,
          commands: [{
            type: "call", source: "park", definition: receiver,
            bindings: [
              { type: "input", source: "ride", target: "ride" },
              { type: "input", source: "cue", target: "cue" },
            ],
          }],
          outputs: [0],
        },
      },
    ],
    outputs: [1],
  };
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [root] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  for (const radius of [1.5, 12]) {
    let reads: number = 0;
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([
      ...inputs(radius), { type: "seconds", name: "opening", get value(): number { ++reads; return 1; } },
    ]);
    if (!bound.success) assert.fail(bound.errors[0]!.reason);
    const [ride, frame]: readonly IAutoMovieMotionOutput[] = bound.value;
    assert.ok(ride?.type === "ackermannDrive" && frame?.type === "frame");
    assert.deepEqual(frame.occurrence.path, [1, 0, 1]);
    if (radius === 1.5) {
      assert.ok(!ride.value.success && !frame.value.success);
      assert.equal(frame.value, ride.value);
      assert.equal(reads, 0);
    } else {
      assert.ok(ride.value.success && frame.value.success);
      assert.equal(reads, 1);
      assert.ok(vclose(frame.value.value.at(2).position, ride.value.value.pose(1).root.position));
    }
  }
});

test("the local destination must equal the parent source before any binding", (): void => {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [definition("another vehicle")] });
  assert.ok(!compiled.success);
  assert.deepEqual(compiled.errors.map((issue: IAutoMovieMotionProgramError): string => issue.path),
    ["roots[0].commands[3].local"]);
});

test("a root projection reads once with its original receiver and never forces joint channels", (): void => {
  let reads: number = 0;
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const plan: IAutoMovieMotionEntityPlan = {
    start: 0, end: 3, entity: vehicleEntities.car().entity, instants: [], cycles: [],
    root(time: number): IAutoMovieRigidTransform {
      assert.equal(this, plan);
      assert.equal(time, 1);
      ++reads;
      return frame;
    },
    pose(): never { throw new Error("No pose fallback."); },
    rate(): never { throw new Error("No speed request."); },
  };
  const held: IAutoMovieMotionTransformTrack | undefined = captureMotionRoot(capture, plan, 1, 0, 3);
  assert.ok(held);
  frame.position.x = 99;
  assert.equal(held.at(3).position.x, 1);
  assert.equal(held.at(0).position.x, 1);
  assert.equal(reads, 1);
});
test("the final common instant survives but a later opening has no frame", (): void => {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [definition("chassis")] });
  assert.ok(compiled.success);
  const plan: IAutoMovieMotionPlan = compiled.value;
  function bind(first: number): ReturnType<IAutoMovieMotionPlan["bind"]> {
    return plan.bind([
      ...inputs(12),
      { type: "seconds", name: "opening", value: 0 }, { type: "seconds", name: "closing", value: 4 },
      { type: "seconds", name: "first", value: first }, { type: "seconds", name: "last", value: 5 },
    ]);
  }
  const meeting: ReturnType<typeof bind> = bind(4);
  assert.ok(meeting.success);
  const result: IAutoMovieMotionOutput = meeting.value[0]!;
  assert.ok(result.type === "frame" && result.value.success);
  const frame: IAutoMovieMotionTransformTrack = result.value.value;
  assert.deepEqual([frame.start, frame.end], [4, 4]);
  assert.ok(vclose(frame.at(0).position, { x: 6, y: 0, z: 3 }, 1e-12));
  const disjoint: ReturnType<typeof bind> = bind(4 + 4 * Number.EPSILON);
  assert.ok(!disjoint.success);
  assert.deepEqual(disjoint.errors.map((issue: IAutoMovieMotionProgramError): string => issue.path),
    ["roots[0].commands[3].local"]);
});

test("the pose fallback is exclusive to plans without a root projection", (): void => {
  let calls: number = 0;
  const root: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const plan: IAutoMovieMotionEntityPlan = {
    start: 0, end: 3, entity: vehicleEntities.car().entity, instants: [], cycles: [],
    pose(time: number): ReturnType<IAutoMovieMotionEntityPlan["pose"]> {
      assert.equal(time, 2);
      ++calls;
      return { root, links: {}, travels: {} };
    },
    rate(): never { throw new Error("No speed request."); },
  };
  assert.deepEqual(captureMotionRoot(capture, plan, 2, 0, 3)?.at(0), root);
  plan.root = (): IAutoMovieRigidTransform => ({ ...root, position: { x: Infinity, y: 0, z: 0 } });
  assert.equal(captureMotionRoot(capture, plan, 2, 0, 3), undefined);
  assert.equal(calls, 1);
});
test("a rebind reuses only the unchanged frame law and isolates its published metadata", (): void => {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({
    roots: [{ ...definition("chassis"), outputs: [1, 2, 3] }],
  });
  assert.ok(compiled.success);
  const plan: IAutoMovieMotionPlan = compiled.value;
  let movement: IAutoMovieMotionBinding[] = inputs(12);
  let reads: number = 0;
  function bind(first: number, closing: number): IAutoMovieMotionTransformTrack[] {
    const bound: ReturnType<typeof plan.bind> = plan.bind([
      ...movement,
      { type: "seconds", name: "opening", value: 0 },
      { type: "seconds", name: "closing", get value(): number { ++reads; return closing; } },
      { type: "seconds", name: "first", value: first }, { type: "seconds", name: "last", value: 3 },
    ]);
    assert.ok(bound.success);
    return bound.value.map((result: IAutoMovieMotionOutput): IAutoMovieMotionTransformTrack => {
      if (result.type === "frame" && result.value.success) return result.value.value;
      assert.ok(result.type === "track" && result.value.type === "transform");
      return result.value;
    });
  }
  const original: IAutoMovieMotionTransformTrack[] = bind(0, 4);
  for (const track of original) {
    Object.assign(track.channel, { fromFrame: "corrupted" });
    Object.assign(track, { start: 999 });
  }
  const same: IAutoMovieMotionTransformTrack[] = bind(0, 4);
  assert.deepEqual(same.map((t: IAutoMovieMotionTransformTrack): string => t.channel.fromFrame),
    ["chassis", "lever", "lever"]);
  for (const [i, track] of same.entries()) {
    assert.equal(track.start, 0);
    assert.equal(track.at, original[i]!.at);
  }
  const local: IAutoMovieMotionTransformTrack[] = bind(0, 8);
  assert.equal(local[0]!.at, same[0]!.at);
  assert.notEqual(local[1]!.at, same[1]!.at);
  assert.notEqual(local[2]!.at, same[2]!.at);
  assert.ok(vclose(local[2]!.at(2).position, { x: 3, y: 0, z: 3 }, 1e-12));
  assert.ok(vclose(same[2]!.at(2).position, { x: 4, y: 0, z: 3 }, 1e-12));
  const changed: IAutoMovieMotionTransformTrack[] = bind(-0, 8);
  assert.equal(changed[0]!.start, -0);
  assert.equal(changed[1]!.at, local[1]!.at);
  assert.notEqual(changed[2]!.at, local[2]!.at);
  movement = inputs(13);
  const newPlan: IAutoMovieMotionTransformTrack[] = bind(-0, 8);
  assert.notEqual(newPlan[0]!.at, changed[0]!.at);
  assert.equal(newPlan[1]!.at, changed[1]!.at);
  assert.notEqual(newPlan[2]!.at, changed[2]!.at);
  assert.equal(reads, 5);
});

test("capture checks present headers before movement, retaining only active payload reads", (): void => {
  const result: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [definition("chassis")] });
  assert.ok(result.success);
  const refusal: ReturnType<IAutoMovieMotionPlan["bind"]> = result.value.bind([
    ...inputs(1.5),
    { type: "scalar", name: "opening", get value(): never { throw new Error("instant"); } },
    { type: "scalar", name: "first", get value(): never { throw new Error("start"); } },
    { type: "seconds", name: "last", get value(): never { throw new Error("end"); } },
  ]);
  assert.ok(!refusal.success);
  assert.deepEqual(refusal.errors.map((issue: IAutoMovieMotionProgramError): string => issue.path),
    ["roots[0].commands[1].instant", "roots[0].commands[1].start"]);
});

test.each([false, true])("alternating repeated readers retain exact dependencies across binds, traced=%s",
  (traced: boolean): void => {
    const child: IAutoMovieMotionDefinition = definition("chassis");
    const hits: unknown[] = [];
    function observe(event: IMotionTraceEvent): void {
      if (event.type === "shared" && event.slot !== 0)
        hits.push([event.slot, event.execution.iterations, event.producer?.iterations, event.producerGeneration, event.versions]);
    }
    const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
      name: "alternate", parameters: child.parameters, outputs: [0], commands: [{
        type: "repeat", source: "turns", count: { type: "value", value: 2 }, body: {
          type: "call", source: "car", definition: child,
          bindings: child.parameters.map((input: IAutoMovieMotionParameter): IAutoMovieMotionArgument =>
            ({ type: "input", source: input.name, target: input.name })),
        },
      }],
    }] }, traced ? observe : undefined);
    assert.ok(compiled.success);
    const plan: IAutoMovieMotionPlan = compiled.value;
    const base: IAutoMovieMotionBinding[] = inputs(12);
    function bind(a: number, b: number): IAutoMovieMotionTransformTrack[] {
      let reads: number = 0;
      hits.length = 0;
      const bound: ReturnType<typeof plan.bind> = plan.bind([...base,
        { type: "seconds", name: "opening", value: 0 },
        { type: "seconds", name: "first", value: 0 }, { type: "seconds", name: "last", value: 3 },
        { type: "seconds", name: "closing", get value(): number { return ++reads === 1 ? a : b; } },
      ]);
      assert.ok(bound.success);
      assert.equal(reads, 2);
      return bound.value.map((output: IAutoMovieMotionOutput, index: number): IAutoMovieMotionTransformTrack => {
        assert.ok(output.type === "frame" && output.value.success);
        assert.deepEqual(output.occurrence.iterations, [index]);
        assert.ok(vclose(output.value.value.at(2).position, { x: 2 + 8 / (index === 0 ? a : b), y: 0, z: 3 }, 1e-12));
        return output.value.value;
      });
    }
    const first: IAutoMovieMotionTransformTrack[] = bind(4, 8);
    assert.deepEqual(hits, []);
    const same: IAutoMovieMotionTransformTrack[] = bind(4, 8);
    assert.deepEqual(hits, traced ? [0, 1].flatMap((i: number): unknown[] =>
      [1, 2, 3].map((slot: number): unknown => [slot, [i], [i], 1, []])) : []);
    assert.equal(same[0]!.at, first[0]!.at);
    assert.equal(same[1]!.at, first[1]!.at);
    assert.notEqual(first[0]!.at, first[1]!.at);
    const changed: IAutoMovieMotionTransformTrack[] = bind(16, 8);
    assert.notEqual(changed[0]!.at, first[0]!.at);
    assert.equal(changed[1]!.at, first[1]!.at);
    const again: IAutoMovieMotionTransformTrack[] = bind(4, 8);
    assert.notEqual(again[0]!.at, first[0]!.at);
    assert.equal(again[1]!.at, first[1]!.at);
  });
