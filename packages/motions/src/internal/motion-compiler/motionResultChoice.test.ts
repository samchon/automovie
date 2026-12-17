import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOutput,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionProgramError,
  IAutoMovieMotionBinding,
  IAutoMovieVector3,
  IAutoMovieMotionCase,
  IAutoMovieMotionChoice,
  IAutoMovieMotionCommand,
  IAutoMovieMotionParameter,
  IAutoMovieMotionPlan,
  IAutoMovieMotionSlotSelector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

function choice(selector: IAutoMovieMotionSlotSelector, labels: readonly string[]): IAutoMovieMotionChoice {
  return {
    type: "choice", source: "decision", selector, labels,
    cases: labels.map((label: string): IAutoMovieMotionCase => ({
      label,
      call: {
        type: "call", source: label, port: 0,
        bindings: [{ type: "input", source: label, target: "value" }],
        definition: {
          name: label, parameters: [{ type: "opaque", name: "value" }],
          commands: [{ type: "opaque", source: "sample", input: "value" }],
          outputs: [0],
        },
      },
    })),
  };
}

function plan(
  parameters: readonly IAutoMovieMotionParameter[],
  commands: readonly IAutoMovieMotionCommand[],
  select: IAutoMovieMotionChoice,
): IAutoMovieMotionPlan {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{
    name: "conditional",
    parameters: [...parameters, ...select.labels.map((name: string): IAutoMovieMotionParameter => ({ type: "opaque" as const, name }))],
    commands: [...commands, select, {
      type: "compute", source: "combine", operator: "add",
      left: { type: "slot", slot: commands.length }, right: { type: "slot", slot: commands.length },
    }],
    outputs: [commands.length + 1],
  }] });
  assert.ok(compiled.success);
  return compiled.value;
}

function check(
  prepared: IAutoMovieMotionPlan,
  inputs: readonly IAutoMovieMotionBinding[],
  label: string,
): void {
  let reads: number = 0;
  // No binding at all for the unchosen arm. A second read changes the result.
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = prepared.bind([...inputs, {
    type: "opaque", name: label, read: (): number => ++reads,
  }]);
  assert.ok(result.success);
  assert.equal(reads, 1);
  assert.deepEqual(result.value.map((item: IAutoMovieMotionOutput): number | false => item.type === "scalar" && item.value), [2]);
}

test("recover > 0 selects the landed path at the nearest positive value and forwards one port", (): void => {
  const prepared: IAutoMovieMotionPlan = plan([{ type: "scalar", name: "recover" }], [
    { type: "read", input: "recover", source: "recover" },
  ], choice({ type: "positive", slot: 0 }, ["nonpositive", "positive"]));
  for (const value of [-0, Number.MIN_VALUE, 0, -Number.MIN_VALUE])
    check(prepared, [{ type: "scalar", name: "recover", value }], value === Number.MIN_VALUE ? "positive" : "nonpositive");
});

test("an unrequested native human result governs only the selected continuation", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  const prepared: IAutoMovieMotionPlan = plan([{ type: "human", name: "actor" }], [{
    type: "compose", input: "actor", source: "pause",
    law: {
      type: "human",
      timing: { type: "sequence", props: { phases: [{ name: "wait", length: 1, fixed: true }] } },
      base: { type: "entered", props: {} }, parts: [], policy: {},
    },
  }], choice({ type: "outcome", slot: 0 }, ["accepted", "refused"]));
  for (const wait of [1, -1, 2])
    check(prepared, [{ type: "human", name: "actor", context, binding: { lengths: { wait } } }],
      wait === -1 ? "refused" : "accepted");
});

test("a finite flight tests contact without demanding a published impact or material", (): void => {
  const prepared: IAutoMovieMotionPlan = plan([
    { type: "flightLaunch", name: "ball" }, { type: "flightPlane", name: "floor" },
  ], [
    { type: "solve", source: "launch", law: { type: "flightLaunch", launch: "ball" } },
    { type: "solve", source: "contact", law: { type: "flightImpact", flight: 0, plane: "floor" } },
  ], choice({ type: "contact", slot: 1 }, ["hit", "miss", "refused"]));
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const y of [1, 2, 1])
    check(prepared, [
      { type: "flightLaunch", name: "ball", generation: y, value: {
        origin: { ...zero, y }, velocity: { ...zero, y: -1 }, gravity: zero,
        radius: 0.125, scope: { start: 0, end: 1 },
      } },
      { type: "flightPlane", name: "floor", generation: 1, value: {
        id: "floor", point: zero, normal: { ...zero, y: 1 }, velocity: zero,
      } },
    ], y === 1 ? "hit" : "miss");
  // A physical refusal cannot be silently reclassified as a miss. There is
  // deliberately no plane binding because no launch can reach that stage.
  check(prepared, [{
    type: "flightLaunch", name: "ball", generation: 0, value: {
      origin: zero, velocity: zero, gravity: zero, radius: 0, scope: { start: 0, end: 1 },
    },
  }], "refused");
});

test("an unused pure choice and literal repeat never demand their scalar inputs", (): void => {
  const call: IAutoMovieMotionCall = {
    type: "call", source: "read", port: 0,
    bindings: [{ type: "input", source: "expensive", target: "x" }],
    definition: {
      name: "sample", parameters: [{ type: "scalar", name: "x" }],
      commands: [{ type: "read", source: "value", input: "x" }], outputs: [0],
    },
  } as const;
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{
    name: "unused", parameters: [{ type: "scalar", name: "expensive" }],
    commands: [
      { type: "read", source: "input", input: "expensive" },
      {
        type: "choice", source: "guard", selector: { type: "positive", slot: 0 },
        labels: ["positive", "nonpositive"],
        cases: [{ label: "positive", call }, { label: "nonpositive", call }],
      },
      { type: "repeat", source: "loop", count: { type: "value", value: 3 }, body: call, carry: "x" },
    ],
    outputs: [],
  }] });
  assert.ok(result.success);
  assert.deepEqual(result.value.bind([]), { success: true, value: [] });
  assert.ok(result.value.bind([{
    type: "scalar", name: "expensive",
    get value(): never { throw new Error("An unused pure subtree read a scalar."); },
  }]).success);
});

test("wrong producer and incomplete result cases report independent authored paths", (): void => {
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{
    name: "bad", parameters: [{ type: "opaque", name: "hit" }, { type: "opaque", name: "refused" }],
    commands: [
      { type: "compute", source: "number", operator: "add",
        left: { type: "value", value: 1 }, right: { type: "value", value: 2 } },
      choice({ type: "contact", slot: 0 }, ["hit", "refused"]),
    ],
    outputs: [],
  }] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionProgramError): string => error.path),
    ["roots[0].commands[1].selector.slot", "roots[0].commands[1].labels"]);
});
test("unsubscribed event arms leave the entire selector dormant across binds", (): void => {
  function arm(label: string): IAutoMovieMotionCase {
    return { label, call: {
      type: "call", source: label, bindings: [{ type: "input", source: "cue", target: "at" }],
      definition: {
        name: label, parameters: [{ name: "at", type: "seconds" }], outputs: [0],
        commands: [{ type: "emit", source: label, name: label, instant: "at" }],
      },
    } };
  }
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [{
      name: "optional cue", parameters: [
        { name: "choice", type: "scalar" }, { name: "cue", type: "seconds" }, { name: "live", type: "opaque" },
      ],
      commands: [
        { type: "read", source: "condition", input: "choice" },
        { type: "choice", source: "branch", selector: { type: "positive", slot: 0 },
          labels: ["positive", "nonpositive"], cases: [arm("positive"), arm("nonpositive")] },
        { type: "opaque", source: "live", input: "live" },
      ],
      outputs: [],
    }] });
  assert.ok(compiled.success);
  const log: string[] = [];
  const live: IAutoMovieMotionBinding = { type: "opaque", name: "live", read(): number {
    log.push("effect");
    return 1;
  } };
  assert.ok(compiled.value.bind([live]).success);
  assert.ok(compiled.value.bind([
    live, { name: "choice", type: "scalar", get value(): number { log.push("read"); return -0; } },
    { name: "cue", type: "seconds", value: 2 },
  ], (event: IAutoMovieMotionEmitOutput): void => { log.push(event.name); }).success);
  assert.ok(compiled.value.bind([live, { name: "choice", type: "scalar", get value(): never {
    throw new Error("The dormant selector is not a dependency of the later effect.");
  } }]).success);
  assert.deepEqual(log, ["effect", "read", "nonpositive", "effect", "effect"]);
});
