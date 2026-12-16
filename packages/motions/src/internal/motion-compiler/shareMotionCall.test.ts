import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionProgram } from "./compileMotionProgram";
import type { IMotionTraceEvent } from "./trace/IMotionTraceEvent";

const body: IAutoMovieMotionDefinition = {
  name: "double", parameters: [{ type: "scalar", name: "x" }],
  commands: [
    { type: "read", source: "x", input: "x" },
    { type: "compute", source: "double", operator: "add", left: { type: "slot", slot: 0 }, right: { type: "slot", slot: 0 } },
  ],
  outputs: [1, 0],
};

function call(slot: number): IAutoMovieMotionCall {
  return { type: "call", source: "instance", definition: body, port: 0, bindings: [{ type: "slot", target: "x", slot }] };
}

function prepare(definition: IAutoMovieMotionDefinition, trace: IMotionTraceEvent[]): IAutoMovieMotionPlan {
  const result: ReturnType<typeof compileMotionProgram> =
    compileMotionProgram({ roots: [definition] }, (event: IMotionTraceEvent): void => { trace.push(event); });
  assert.ok(result.success);
  return result.value;
}

function parent(commands: readonly IAutoMovieMotionCommand[], outputs: readonly number[]): IAutoMovieMotionDefinition {
  return {
    name: "pair", parameters: [{ type: "scalar", name: "value" }],
    commands: [{ type: "read", source: "live", input: "value" }, ...commands],
    outputs,
  };
}

function values(result: ReturnType<IAutoMovieMotionPlan["bind"]>): number[] {
  assert.ok(result.success);
  return result.value.map((value: IAutoMovieMotionOutput): number => {
    assert.ok(value.type === "scalar");
    return value.value;
  });
}

test("each iteration keeps its own scalar, publishing both occurrences from one nested producer", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const plan: IAutoMovieMotionPlan = prepare({
    name: "repeat", parameters: [{ type: "scalar", name: "input" }],
    commands: [{
      type: "repeat", count: { type: "value", value: 2 }, source: "twice",
      body: {
        type: "call", source: "activate", definition: parent([call(0), call(0)], [1, 2]),
        bindings: [{ type: "input", source: "input", target: "value" }],
      },
    }], outputs: [0],
  }, trace);
  let reads: number = 0;
  const input: IAutoMovieMotionBinding = { type: "scalar", name: "input", get value(): number { return ++reads; } };
  for (const expected of [[2, 2, 4, 4], [6, 6, 8, 8]]) {
    trace.length = 0;
    assert.deepEqual(values(plan.bind([input])), expected);
    assert.deepEqual(trace.flatMap((event: IMotionTraceEvent): unknown[] => event.type === "shared"
      ? [[event.execution.path, event.execution.iterations, event.producer?.path, event.producer?.iterations]] : []),
    [[[0, 2], [0], [0, 1], [0]], [[0, 2], [1], [0, 1], [1]]]);
    assert.equal(trace.filter((event: IMotionTraceEvent): boolean =>
      event.type === "retained" && event.execution.path.length === 3).length, 4);
  }
  assert.equal(reads, 4);
});

test("the first reached suspended call can be the later declaration", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const sum: IAutoMovieMotionCommand = {
    type: "compute", operator: "add", source: "use second first",
    left: { type: "slot", slot: 2 }, right: { type: "slot", slot: 1 },
  };
  const plan: IAutoMovieMotionPlan = prepare(parent([call(0), call(0), sum], [3]), trace);
  assert.deepEqual(values(plan.bind([{ type: "scalar", name: "value", value: 2 }])), [8]);
  assert.deepEqual(trace.flatMap((event: IMotionTraceEvent): unknown[] => event.type === "shared"
    ? [[event.execution.path, event.producer?.path, event.versions]] : []), [[[1], [2], []]]);
  const failed: ReturnType<typeof plan.bind> =
    plan.bind([{ type: "scalar", name: "value", value: Number.MAX_VALUE }]);
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors.map((error: IAutoMovieMotionProgramError): readonly number[] | undefined => error.occurrence?.path), [[2, 1]]);
  assert.equal(failed.value, null);
  const unused: IAutoMovieMotionPlan = prepare(parent([call(0), call(0)], []), []);
  assert.deepEqual(values(unused.bind([])), []);
});

test("equal computed arguments share through two call depths without forcing unused siblings", (): void => {
  const add: IAutoMovieMotionCommand = {
    type: "compute", source: "increment", operator: "add",
    left: { type: "slot", slot: 0 }, right: { type: "value", value: 1 },
  };
  for (const outputs of [[], [5], [6], [5, 6]]) {
    const trace: IMotionTraceEvent[] = [];
    const plan: IAutoMovieMotionPlan = prepare(parent([
      add, add, call(1), call(2), call(3), call(4),
    ], outputs), trace);
    let reads: number = 0;
    assert.deepEqual(values(plan.bind([{
      type: "scalar", name: "value", get value(): number { ++reads; return 2; },
    }])), outputs.map((): number => 12));
    assert.equal(reads, outputs.length === 0 ? 0 : 1);
    const aliases: number[] = trace.flatMap((event: IMotionTraceEvent): number[] =>
      event.type === "shared" ? [event.slot] : []);
    assert.deepEqual(aliases, outputs.length === 2 ? [2, 4, 6] : []);
    if (outputs[0] !== 6) continue;
    const failed: ReturnType<typeof plan.bind> =
      plan.bind([{ type: "scalar", name: "value", value: Number.MAX_VALUE }]);
    assert.ok(!failed.success);
    assert.deepEqual(failed.errors[0]!.occurrence?.path, [4, 1]);
  }
});

test("different definitions, selected ports, slot sources and direct reads never alias", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const live: IAutoMovieMotionCall = {
    ...call(0), bindings: [{ type: "input", source: "value", target: "x" }],
  };
  const plan: IAutoMovieMotionPlan = prepare(parent([
    { type: "read", source: "next", input: "value" },
    call(0), call(1), { ...call(0), port: 1 }, { ...call(0), definition: { ...body } }, live, live,
  ], [2, 3, 4, 5, 6, 7]), trace);
  let reads: number = 0;
  assert.deepEqual(values(plan.bind([{ type: "scalar", name: "value", get value(): number { return ++reads; } }])),
    [2, 4, 1, 2, 6, 8]);
  assert.equal(reads, 4);
  assert.ok(!trace.some((event: IMotionTraceEvent): boolean => event.type === "shared"));
});

test("a child that validates or publishes still runs once at each reached call", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const active: IAutoMovieMotionDefinition = {
    ...body, parameters: [...body.parameters, { type: "seconds", name: "cue" }],
    commands: [...body.commands,
      { type: "check", input: { type: "slot", slot: 0 }, source: "bounds", minimum: 0, maximum: 1 },
      { type: "emit", name: "beat", source: "cue", instant: "cue" },
    ],
  };
  const invocation: IAutoMovieMotionCall = {
    ...call(0), definition: active, bindings: [...call(0).bindings, { type: "input", source: "t", target: "cue" }],
  };
  const base: IAutoMovieMotionDefinition = parent([invocation, invocation], [1, 2]);
  const plan: IAutoMovieMotionPlan = prepare({
    ...base, parameters: [...base.parameters, { type: "seconds", name: "t" }],
  }, trace);
  const published: number[] = [];
  const observe: (event: IAutoMovieMotionEmitOutput) => void =
    (event: IAutoMovieMotionEmitOutput): void => { published.push(event.occurrence.path[0]!); };
  assert.deepEqual(values(plan.bind([
    { type: "scalar", name: "value", value: 1 }, { type: "seconds", name: "t", value: 3 },
  ], observe)), [2, 2]);
  assert.deepEqual(published, [1, 2]);
  const refused: ReturnType<typeof plan.bind> = plan.bind([
    { type: "scalar", name: "value", value: 2 }, { type: "seconds", name: "t", value: 3 },
  ], observe);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors[0]!.occurrence?.path, [1, 2]);
  assert.deepEqual(published, [1, 2]);
  assert.ok(!trace.some((event: IMotionTraceEvent): boolean => event.type === "shared"));
});
test("argument order is immaterial but target identity and a reached check split call groups", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const two: IAutoMovieMotionDefinition = {
    ...body, parameters: [...body.parameters, { type: "scalar", name: "unused" }],
  };
  const one: IAutoMovieMotionCall = { ...call(0), definition: two, bindings: [
    { type: "slot", slot: 0, target: "x" }, { type: "slot", slot: 1, target: "unused" },
  ] };
  const reordered: IAutoMovieMotionCall = { ...one, bindings: [...one.bindings].reverse() };
  const swapped: IAutoMovieMotionCall = { ...one, bindings: [
    { type: "slot", slot: 0, target: "unused" }, { type: "slot", slot: 1, target: "x" },
  ] };
  const plan: IAutoMovieMotionPlan = prepare(parent([
    { type: "read", source: "other", input: "value" },
    one, reordered, swapped,
    { type: "check", input: { type: "slot", slot: 0 }, source: "gate", minimum: 0, maximum: 2 },
    reordered,
  ], [2, 3, 4, 6]), trace);
  let reads: number = 0;
  assert.deepEqual(values(plan.bind([{ type: "scalar", name: "value", get value(): number { return ++reads; } }])),
    [2, 2, 4, 2]);
  assert.deepEqual(trace.flatMap((event: IMotionTraceEvent): unknown[] =>
    event.type === "shared" ? [[event.slot, event.producer?.path]] : []), [[3, [2]]]);
});
test("an all-slot child retains its own validation cut at both call sites", (): void => {
  const trace: IMotionTraceEvent[] = [];
  const checked: IAutoMovieMotionDefinition = {
    ...body, commands: [...body.commands, {
      type: "check", source: "local bounds", minimum: 0, maximum: 10, input: { type: "slot", slot: 1 },
    }],
  };
  const child: IAutoMovieMotionCall = { ...call(0), definition: checked };
  const plan: IAutoMovieMotionPlan = prepare(parent([child, child], [1, 2]), trace);
  assert.deepEqual(values(plan.bind([{ type: "scalar", name: "value", value: 3 }])), [6, 6]);
  assert.deepEqual(trace.flatMap((event: IMotionTraceEvent): unknown[] =>
    event.type === "retained" && event.execution.path.length === 2 && event.slot === 2
      ? [event.execution.path] : []), [[1, 2], [2, 2]]);
  assert.ok(!trace.some((event: IMotionTraceEvent): boolean => event.type === "shared"));
});
