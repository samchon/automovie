import type {
  IAutoMovieMotionCompute,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionProgram } from "./compileMotionProgram";
import type { IMotionTraceEvent } from "./trace/IMotionTraceEvent";

test("sharing keeps signed literals and each live input projection distinct", (): void => {
  function product(slot: number, scale: number): IAutoMovieMotionCompute {
    return { type: "compute", operator: "multiply", source: "scale",
      left: { type: "slot", slot }, right: { type: "value", value: scale } };
  }
  const root: IAutoMovieMotionDefinition = {
    name: "scale", parameters: [{ type: "scalar", name: "x" }],
    commands: [
      { type: "read", source: "a", input: "x" },
      { type: "read", source: "b", input: "x" },
      product(0, 0), product(0, -0), product(0, -0), product(1, -0),
      product(3, 2), product(4, 2),
    ],
    outputs: [2, 3, 4, 5, 6, 7],
  };
  const events: IMotionTraceEvent[] = [];
  const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [root] }, (event: IMotionTraceEvent): void => { events.push(event); });
  assert.ok(plan.success);
  let reads: number = 0;
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([{ type: "scalar", name: "x", get value(): number {
    ++reads;
    return 2;
  } }]);
  assert.ok(bound.success);
  assert.equal(reads, 2);
  assert.deepEqual(bound.value.map((item: IAutoMovieMotionOutput): number | false => item.type === "scalar" && item.value), [0, -0, -0, -0, -0, -0]);
  assert.deepEqual(events.flatMap((event: IMotionTraceEvent): [number, number, readonly number[] | undefined][] => event.type === "shared"
    ? [[event.slot, event.canonical, event.producer?.path]] : []), [[4, 3, [3]], [7, 6, [6]]]);
});

test("requesting a later identical port cannot activate its undemanded predecessor", (): void => {
  const expression: IAutoMovieMotionCompute = { type: "compute", operator: "add", source: "sum",
    left: { type: "value", value: 4 }, right: { type: "value", value: 5 } };
  const events: IMotionTraceEvent[] = [];
  const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({
    roots: [{ name: "demand", parameters: [], commands: [expression, expression], outputs: [1] }],
  }, (event: IMotionTraceEvent): void => { events.push(event); });
  assert.ok(plan.success);
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([]);
  assert.ok(result.success);
  const output: IAutoMovieMotionOutput = result.value[0]!;
  assert.ok(output.type === "scalar" && output.value === 9);
  assert.deepEqual(events.filter((e: IMotionTraceEvent): boolean => e.type === "retained").map((e: IMotionTraceEvent): number => e.slot), [1]);
  assert.ok(!events.some((e: IMotionTraceEvent): boolean => e.type === "shared"));
});

test("a reached validation separates shared expressions and retains only the admitted prefix", (): void => {
  const expression: IAutoMovieMotionCompute = {
    type: "compute", operator: "add", source: "sum",
    left: { type: "value", value: 4 }, right: { type: "value", value: 5 },
  };
  const events: IMotionTraceEvent[] = [];
  const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
    name: "validate", parameters: [{ type: "scalar", name: "limit" }],
    commands: [
      expression,
      { type: "read", source: "limit", input: "limit" },
      { type: "check", source: "gate", input: { type: "slot", slot: 1 }, minimum: 0, maximum: 1 },
      expression, expression,
    ],
    outputs: [0, 3, 4],
  }] }, (event: IMotionTraceEvent): void => { events.push(event); });
  assert.ok(plan.success);
  for (const value of [1, 2, 0]) {
    events.length = 0;
    const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([{ type: "scalar", name: "limit", value }]);
    assert.equal(result.success, value <= 1);
    assert.deepEqual(result.value?.map((item: IAutoMovieMotionOutput): number | false => item.type === "scalar" && item.value),
      value <= 1 ? [9, 9, 9] : [9]);
    assert.deepEqual(events.flatMap((event: IMotionTraceEvent): [number, number][] => event.type === "shared"
      ? [[event.slot, event.canonical]] : []), value <= 1 ? [[4, 3]] : []);
  }
});

test("a pure carry checks its count before demanding a single seed for all consumers", (): void => {
  const root: IAutoMovieMotionDefinition = {
    name: "loop", parameters: [{ type: "scalar", name: "initial" }, { type: "scalar", name: "count" }],
    commands: [
      { type: "read", source: "size", input: "count" },
      {
        type: "repeat", source: "loop", count: { type: "slot", slot: 0 }, carry: "x",
        body: {
          type: "call", source: "step", port: 0,
          bindings: [{ type: "input", source: "initial", target: "x" }],
          definition: {
            name: "advance", parameters: [{ type: "scalar", name: "x" }],
            commands: [
              { type: "read", source: "seed", input: "x" },
              { type: "compute", source: "increment", operator: "add",
                left: { type: "slot", slot: 0 }, right: { type: "value", value: 1 } },
            ],
            outputs: [1],
          },
        },
      },
      { type: "compute", source: "double", operator: "add",
        left: { type: "slot", slot: 1 }, right: { type: "slot", slot: 1 } },
    ],
    outputs: [],
  };
  for (const outputs of [[], [2], [1, 2]]) {
    const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{ ...root, outputs }] });
    assert.ok(plan.success);
    for (const count of [0, 1, 3]) {
      let reads: number = 0;
      const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([
        { type: "scalar", name: "count", value: count },
        { type: "scalar", name: "initial", get value(): number {
          assert.ok(count > 0 && outputs.length > 0);
          ++reads;
          return 2;
        } },
      ]);
      assert.equal(reads, count > 0 && outputs.length > 0 ? 1 : 0);
      assert.equal(result.success, count > 0);
      if (result.success)
        assert.deepEqual(result.value.map((item: IAutoMovieMotionOutput): number | false => item.type === "scalar" && item.value),
          outputs.map((slot: number): number => slot * (2 + count)));
    }
  }
});

test("an event-only body enters only for an event consumer", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
    name: "steps", parameters: [{ type: "seconds", name: "t" }],
    commands: [{
      type: "repeat", source: "steps", count: { type: "value", value: 3 },
      body: {
        type: "call", source: "step", bindings: [{ type: "input", source: "t", target: "at" }],
        definition: {
          name: "step", parameters: [{ type: "seconds", name: "at" }],
          commands: [{ type: "emit", source: "beat", name: "beat", instant: "at" }],
          outputs: [],
        },
      },
    }], outputs: [],
  }] }, (event: IMotionTraceEvent): void => { trace.push(event); });
  assert.ok(plan.success);
  assert.ok(plan.value.bind([]).success);
  assert.deepEqual(trace, [{
    type: "eliminated", stage: "binding", slot: 0, reason: "undemanded",
    source: { root: 0, path: [0], iterations: [] },
  }]);
  trace.length = 0;
  const occurrences: number[] = [];
  const observed: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([{ type: "seconds", name: "t", value: 1 }],
    (event: IAutoMovieMotionEmitOutput): void => { occurrences.push(event.occurrence.iterations[0]!); });
  assert.ok(observed.success);
  assert.deepEqual(observed.value, []);
  assert.deepEqual(occurrences, [0, 1, 2]);
  assert.deepEqual(trace.map((event: IMotionTraceEvent): unknown =>
    event.type === "retained" ? [event.execution.path, event.execution.iterations] : event.type),
  [[[0, 0], [0]], [[0, 0], [1]], [[0, 0], [2]], [[0], []]]);
});
