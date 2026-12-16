import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTimePlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { vehicleEntities } from "../../test/motions/vehicleEntities";
import { compileMotionProgram } from "../compileMotionProgram";
import type { IMotionRetained } from "../trace/IMotionRetained";
import type { IMotionShared } from "../trace/IMotionShared";
import type { IMotionTraceEvent } from "../trace/IMotionTraceEvent";
import type { IMotionObservation } from "./IMotionObservation";

/**
 * A scalar is both the selector and the input to two grandchildren. A
 * different, unrequested call contains a live read and a dead pure result.
 */
function scalarRoot(): IAutoMovieMotionDefinition {
  const leaf: IAutoMovieMotionDefinition = {
    name: "leaf", parameters: [{ type: "scalar", name: "value" }],
    commands: [{ type: "read", input: "value", source: "leaf input" }], outputs: [0],
  };
  const read: IAutoMovieMotionCall = {
    type: "call", source: "leaf", definition: leaf, port: 0,
    bindings: [{ type: "input", source: "operand", target: "value" }],
  };
  const pair: IAutoMovieMotionDefinition = {
    name: "pair", parameters: [{ type: "scalar", name: "operand" }],
    commands: [read, read, {
      type: "compute", source: "sum", operator: "add",
      left: { type: "slot", slot: 0 }, right: { type: "slot", slot: 1 },
    }], outputs: [2],
  };
  const live: IAutoMovieMotionDefinition = {
    name: "presence",
    parameters: [{ type: "opaque", name: "check" }, { type: "scalar", name: "unused" }],
    commands: [
      { type: "opaque", input: "check", source: "observe once" },
      { type: "read", input: "unused", source: "dead value" },
    ], outputs: [1],
  };
  return {
    name: "shared argument",
    parameters: [
      { type: "scalar", name: "source" }, { type: "scalar", name: "dead" },
      { type: "opaque", name: "required" }, { type: "opaque", name: "alternative" },
    ],
    commands: [
      { type: "read", source: "root value", input: "source" },
      { type: "read", source: "dead producer", input: "dead" },
      {
        type: "choice", source: "branch", selector: { type: "positive", slot: 0 },
        labels: ["positive", "nonpositive"], cases: [
          { label: "positive", call: {
            type: "call", source: "pair", definition: pair, port: 0,
            bindings: [{ type: "slot", slot: 0, target: "operand" }],
          } },
          { label: "nonpositive", call: {
            type: "call", source: "alternative", definition: live, port: 0,
            bindings: [
              { type: "input", source: "alternative", target: "check" },
              { type: "slot", slot: 0, target: "unused" },
            ],
          } },
        ],
      },
      {
        type: "call", source: "side effect", definition: live, port: 0,
        bindings: [
          { type: "input", source: "required", target: "check" },
          { type: "slot", slot: 1, target: "unused" },
        ],
      },
    ], outputs: [2],
  };
}

test.each([false, true])("a nested selector shares one producer and retains mandatory reads, observed=%s",
  (observed: boolean): void => {
    const events: IMotionRetained[] = [];
    function trace(event: IMotionTraceEvent): void {
      if (event.type === "retained") events.push(event);
    }
    const plan: ReturnType<typeof compileMotionProgram> =
      compileMotionProgram({ roots: [scalarRoot()] }, observed ? trace : undefined);
    if (!plan.success) assert.fail(plan.errors[0]!.reason);
    let generation: number = 0;
    for (const value of [2, 3, -1, 4]) {
      ++generation;
      events.length = 0;
      let evaluations: number = 0;
      const order: string[] = [];
      const bindings: IAutoMovieMotionBinding[] = [
        { type: "scalar", name: "source", get value(): number { ++evaluations; return value; } },
        { type: "scalar", name: "dead", get value(): never { return assert.fail("dead input"); } },
        { type: "opaque", name: "required", read: (): number => order.push("required") },
        { type: "opaque", name: "alternative", read: (): number => order.push("alternative") },
      ];
      const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind(bindings);
      if (!result.success) assert.fail(result.errors[0]!.reason);
      assert.equal(evaluations, 1);
      assert.deepEqual(order, value > 0 ? ["required"] : ["alternative", "required"]);
      const output: IAutoMovieMotionOutput = result.value[0]!;
      assert.ok(output.type === "scalar");
      assert.equal(output.value, value > 0 ? 2 * value : value);
      if (!observed) continue;
      const source: IMotionObservation | null | undefined = events.find(
        (event: IMotionRetained): boolean => event.execution.path.length === 1 && event.slot === 0,
      )?.resources?.writes[0];
      assert.ok(source);
      assert.equal(source.generation, generation);
      const consumers: IMotionRetained[] = events.filter((event: IMotionRetained): boolean =>
        event.execution.path.length > 1 && event.resources?.resources.reads.some(
          (read): boolean => read.type === "input" && read.kind === "scalar",
        ) === true);
      assert.equal(consumers.length, value > 0 ? 2 : 1);
      for (const event of consumers) assert.deepEqual(event.resources!.reads, [source]);
    }
  });

function clockRoot(outputs: readonly number[]): IAutoMovieMotionDefinition {
  const leaf: IAutoMovieMotionDefinition = {
    name: "signal", parameters: [{ type: "seconds", name: "time" }],
    commands: [{ type: "emit", name: "marker", instant: "time", source: "signal" }], outputs: [0],
  };
  const middle: IAutoMovieMotionDefinition = {
    name: "relay", parameters: [{ type: "seconds", name: "cue" }],
    commands: [{
      type: "call", source: "forward", definition: leaf, bindings: [{ type: "input", source: "cue", target: "time" }],
    }], outputs: [0],
  };
  return {
    name: "nested clock",
    parameters: [
      { type: "seconds", name: "start" }, { type: "seconds", name: "middle" },
      { type: "seconds", name: "end" }, { type: "placement", name: "placement" },
    ],
    commands: [
      { type: "clock", source: "clock", cuts: ["start", "middle", "end"], placement: "placement" },
      ...[0, 1, 0].map((index: number): IAutoMovieMotionCall => ({
        type: "call", source: "publish", definition: middle,
        bindings: [{ type: "cut", slot: 0, index, target: "cue" }],
      })),
    ], outputs,
  };
}

test.each([false, true])("nested time consumers share the reached clock and retain the exact cut, traced=%s",
  (traced: boolean): void => {
    const events: IMotionRetained[] = [];
    function trace(event: IMotionTraceEvent): void {
      if (event.type === "retained") events.push(event);
    }
    const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram(
      { roots: [clockRoot([1, 2, 3])] }, traced ? trace : undefined,
    );
    if (!plan.success) assert.fail(plan.errors[0]!.reason);
    let generation: number = 0;
    for (const [offset, scale, expected] of [[10, 2, [12, 14, 12]], [1, 0.5, [1.5, 2, 1.5]]] as const) {
      ++generation;
      events.length = 0;
      const reads: string[] = [];
      const bindings: IAutoMovieMotionBinding[] = [
        ...["start", "middle", "end"].map((name: string, index: number): IAutoMovieMotionBinding => ({
          type: "seconds", name, get value(): number { reads.push(name); return [1, 2, 4][index]!; },
        })),
        { type: "placement", name: "placement", get value(): IAutoMovieMotionTimePlacement {
          reads.push("placement");
          return { offset, scale };
        } },
      ];
      const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind(bindings);
      if (!result.success) assert.fail(result.errors[0]!.reason);
      assert.deepEqual(reads, ["start", "middle", "end", "placement"]);
      assert.deepEqual(result.value.map((item: IAutoMovieMotionOutput): number | false =>
        item.type === "emit" && item.time), expected);
      if (!traced) continue;
      const clocks: IMotionRetained[] = events.filter((event: IMotionRetained): boolean =>
        event.execution.path.length === 1 && event.slot === 0);
      assert.equal(clocks.length, 1);
      const producer: IMotionObservation | null | undefined = clocks[0]!.resources?.writes[0];
      assert.ok(producer);
      assert.equal(producer.generation, generation);
      const used: IMotionRetained[] = events.filter((event: IMotionRetained): boolean =>
        event.resources?.resources.effects.includes("event") === true);
      assert.deepEqual(used.map((event: IMotionRetained): number | undefined => event.resources?.reads[0]?.cut),
        [0, 1, 0]);
      for (const event of used)
        assert.equal(event.resources!.reads[0]?.identity, producer.identity);
    }
  });

test("an unopened event sink never demands a nested clock", (): void => {
  const result: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [clockRoot([])] });
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const unobserved: ReturnType<IAutoMovieMotionPlan["bind"]> = result.value.bind([]);
  if (!unobserved.success) assert.fail(unobserved.errors[0]!.reason);
  assert.deepEqual(unobserved.value, []);
});

test("a child frame activates its caller's clock only after its movement succeeds", (): void => {
  const child: IAutoMovieMotionDefinition = {
    name: "snapshot",
    parameters: [
      { type: "ackermannVehicle", name: "car" }, { type: "vehicleCourse", name: "course" },
      { type: "seconds", name: "early" }, { type: "seconds", name: "late" },
    ],
    commands: [
      { type: "solve", source: "drive", law: { type: "ackermannDrive", vehicle: "car", course: "course" } },
      {
        type: "capture", source: "root", movement: 0, instant: "early", start: "early", end: "late",
        channel: { type: "transform", entity: "car", name: "root", fromFrame: "chassis", toFrame: "world" },
      },
    ], outputs: [1],
  };
  const root: IAutoMovieMotionDefinition = {
    name: "placed movement",
    parameters: [
      { type: "ackermannVehicle", name: "vehicle" }, { type: "vehicleCourse", name: "road" },
      { type: "seconds", name: "localStart" }, { type: "seconds", name: "localEnd" },
      { type: "placement", name: "place" },
    ],
    commands: [
      { type: "clock", source: "clock", cuts: ["localStart", "localEnd"], placement: "place" },
      { type: "call", source: "child", definition: child, bindings: [
        { type: "input", source: "vehicle", target: "car" },
        { type: "input", source: "road", target: "course" },
        { type: "cut", slot: 0, index: 0, target: "early" },
        { type: "cut", slot: 0, index: 1, target: "late" },
      ] },
    ], outputs: [1],
  };
  const events: IMotionRetained[] = [];
  const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [root] },
    (event: IMotionTraceEvent): void => {
      if (event.type === "retained") events.push(event);
    });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  for (const radius of [1.5, 12, 1.5]) {
    events.length = 0;
    let clocks: number = 0;
    const result: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([
      { type: "ackermannVehicle", name: "vehicle", generation: 1, value: vehicleEntities.car() },
      { type: "vehicleCourse", name: "road", generation: radius, value: {
        trajectory: vehicleEntities.plan({
          start: { x: 2, z: 3, heading: 90 }, legs: [{ kind: "turn", radius, angle: 90 }],
          cruise: 2, acceleration: 1, deceleration: 1,
        }),
      } },
      { type: "seconds", name: "localStart", get value(): number { ++clocks; return 0; } },
      { type: "seconds", name: "localEnd", get value(): number { ++clocks; return 1; } },
      { type: "placement", name: "place", get value(): IAutoMovieMotionTimePlacement {
        ++clocks;
        return { offset: 1, scale: 2 };
      } },
    ]);
    if (!result.success) assert.fail(result.errors[0]!.reason);
    const frame: IAutoMovieMotionOutput = result.value[0]!;
    assert.ok(frame.type === "frame");
    assert.equal(frame.value.success, radius === 12);
    const event: IMotionRetained | undefined = events.find((item: IMotionRetained): boolean =>
      item.slot === 1 && item.execution.path.length === 2);
    assert.ok(event?.resources);
    if (!frame.value.success) {
      assert.equal(clocks, 0);
      assert.deepEqual(event.resources.reads.slice(1), [null, null]);
    } else {
      assert.equal(clocks, 3);
      assert.deepEqual([frame.value.value.start, frame.value.value.end], [1, 3]);
      assert.deepEqual(event.resources.reads.slice(1).map(
        (item: IMotionObservation | null | undefined): number | undefined => item?.cut,
      ), [0, 1]);
    }
  }
});

test("two child reads share one resumed port after its mandatory observation", (): void => {
  const observe: IAutoMovieMotionCall = {
    type: "call", source: "producer", port: 0,
    definition: {
      name: "sample once",
      parameters: [{ type: "opaque", name: "observe" }, { type: "scalar", name: "x" }],
      commands: [
        { type: "opaque", input: "observe", source: "side effect" },
        { type: "read", input: "x", source: "resumed value" },
      ], outputs: [1],
    },
    bindings: [
      { type: "input", source: "required", target: "observe" },
      { type: "input", source: "input", target: "x" },
    ],
  };
  const consume: IAutoMovieMotionCall = {
    type: "call", source: "consumer", port: 0,
    definition: {
      name: "read", parameters: [{ type: "scalar", name: "operand" }],
      commands: [{ type: "read", input: "operand", source: "forward" }], outputs: [0],
    },
    bindings: [{ type: "slot", slot: 0, target: "operand" }],
  };
  for (const same of [true, false]) {
    const other: IAutoMovieMotionCall = same ? consume : { ...consume, definition: { ...consume.definition } };
    const reused: IMotionShared[] = [];
    const events: IMotionRetained[] = [];
    const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
      name: "deferred", parameters: [{ type: "opaque", name: "required" }, { type: "scalar", name: "input" }],
      commands: [observe, consume, other], outputs: [1, 2],
    }] }, (event: IMotionTraceEvent): void => {
      if (event.type === "shared") reused.push(event);
      if (event.type === "retained" && event.execution.path.length === 2 && event.execution.path[0] !== 0)
        events.push(event);
    });
    if (!plan.success) assert.fail(plan.errors[0]!.reason);
    const order: string[] = [];
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([
      { type: "opaque", name: "required", read: (): number => order.push("observe") },
      { type: "scalar", name: "input", get value(): number { order.push("demand"); return 7; } },
    ]);
    if (!bound.success) assert.fail(bound.errors[0]!.reason);
    assert.deepEqual(order, ["observe", "demand"]);
    assert.deepEqual(bound.value.map((item: IAutoMovieMotionOutput): number | false =>
      item.type === "scalar" && item.value), [7, 7]);
    assert.deepEqual(reused.map((event: IMotionShared): unknown =>
      [event.execution.path, event.producer?.path]), same ? [[[2], [1]]] : []);
    assert.equal(events.length, same ? 1 : 2);
    const first: IMotionObservation | null | undefined = events[0]!.resources?.reads[0];
    assert.ok(first);
    if (!same) assert.deepEqual(events[1]!.resources?.reads[0], first);
  }
});
