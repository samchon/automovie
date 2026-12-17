import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionProgram } from "./compileMotionProgram";
import type { IMotionTraceEvent } from "./trace/IMotionTraceEvent";

const emit: IAutoMovieMotionCommand = { type: "emit", name: "beat", source: "cue", instant: "cue" };
const check: IAutoMovieMotionCommand = {
  type: "check", source: "child check", input: { type: "value", value: 2 }, minimum: 0, maximum: 1,
};

function child(first: IAutoMovieMotionCommand): IAutoMovieMotionCall {
  return {
    type: "call", source: "child", bindings: [
      { type: "input", source: "cue", target: "cue" }, { type: "slot", slot: 0, target: "x" },
    ],
    definition: {
      name: "child", parameters: [{ type: "seconds", name: "cue" }, { type: "scalar", name: "x" }],
      commands: [
        first, { type: "read", input: "x", source: "child read" },
        { type: "compute", source: "twice", operator: "multiply",
          left: { type: "slot", slot: 1 }, right: { type: "value", value: 2 } },
        { type: "compute", source: "constant", operator: "add",
          left: { type: "value", value: 1 }, right: { type: "value", value: 2 } },
      ], outputs: [2, 3],
    },
  };
}

function prepare(command: IAutoMovieMotionCommand, outputs: readonly number[], traced: boolean): IAutoMovieMotionPlan {
  const definition: IAutoMovieMotionDefinition = {
    name: "caller", parameters: [
      { type: "seconds", name: "cue" }, { type: "scalar", name: "x" }, { type: "opaque", name: "before" },
      { type: "selector", name: "arm" },
    ],
    commands: [
      { type: "read", input: "x", source: "parent read" },
      { type: "opaque", input: "before", source: "parent effect" },
      command,
    ], outputs,
  };
  const trace: IMotionTraceEvent[] = [];
  const prepared: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [definition] },
    traced ? (event: IMotionTraceEvent): void => { trace.push(event); } : undefined);
  assert.ok(prepared.success);
  return prepared.value;
}

test.each([false, true])("a required caller read precedes effects, child checks and throws, traced=%s",
  (traced: boolean): void => {
    const log: string[] = [];
    const inputs: IAutoMovieMotionBinding[] = [
      { type: "seconds", name: "cue", value: 0 },
      { type: "opaque", name: "before", read: (): number => log.push("before") },
    ];
    function observed(): void { log.push("event"); }
    const direct: IAutoMovieMotionCall = child(emit);
    const intermediate: IAutoMovieMotionCall = {
      ...direct, definition: {
        name: "forward", parameters: direct.definition.parameters, outputs: [0],
        commands: [{ ...direct, bindings: [
          { type: "input", target: "x", source: "x" }, { type: "input", target: "cue", source: "cue" },
        ] }],
      },
    };
    for (const call of [direct, intermediate, child(check)]) {
      const plan: IAutoMovieMotionPlan = prepare(call, [2], traced);
      const denied: ReturnType<typeof plan.bind> = plan.bind([...inputs, {
        type: "scalar", name: "x", value: Infinity,
      }], observed);
      assert.ok(!denied.success);
      assert.equal(denied.errors[0]!.origin, "parent read");
      assert.equal(denied.value, null);
      assert.throws((): ReturnType<typeof plan.bind> => plan.bind([...inputs, {
        type: "scalar", name: "x", get value(): never { throw new Error("caller failure"); },
      }], observed), /caller failure/);
      assert.equal(log.length, 0);
      const bound: ReturnType<typeof plan.bind> = plan.bind([...inputs, {
        type: "scalar", name: "x", get value(): number { log.push("read"); return 3; },
      }], observed);
      if (call === direct || call === intermediate) {
        assert.ok(bound.success);
        assert.ok(bound.value[0]?.type === "scalar");
        assert.equal(bound.value[0].value, 6);
        assert.deepEqual(log, ["read", "before", "event"]);
      } else {
        assert.ok(!bound.success);
        assert.equal(bound.errors[0]!.origin, "child check");
        assert.deepEqual(log, ["read", "before"]);
      }
      log.length = 0;
    }
  });

test.each([false, true])("effects alone and another port cannot admit an unused caller input, traced=%s",
  (traced: boolean): void => {
    for (const outputs of [[], [2]]) {
      const plan: IAutoMovieMotionPlan = prepare({ ...child(emit), port: outputs.length }, outputs, traced);
      const log: string[] = [];
      const result: ReturnType<typeof plan.bind> = plan.bind([
        { type: "opaque", name: "before", read: (): number => log.push("before") },
        { type: "seconds", name: "cue", value: 1 },
        { type: "scalar", name: "x", get value(): never { throw new Error("inactive"); } },
      ], (): void => { log.push("event"); });
      assert.ok(result.success);
      assert.deepEqual(log, ["before", "event"]);
      assert.equal(result.value.length, outputs.length);
      if (outputs.length !== 0) {
        assert.ok(result.value[0]?.type === "scalar");
        assert.equal(result.value[0].value, 3);
      }
    }
  });

test.each([false, true])("a conditional read waits for its arm but precedes that arm's event, traced=%s",
  (traced: boolean): void => {
    const plan: IAutoMovieMotionPlan = prepare({
      type: "choice", source: "decision", selector: "arm", labels: ["use", "skip"],
      cases: [
        { label: "use", call: { ...child(emit), port: 0 } },
        { label: "skip", call: { ...child(emit), port: 1 } },
      ],
    }, [2], traced);
    for (const label of ["skip", "use", "missing", "use", "skip"]) {
      const log: string[] = [];
      const result: ReturnType<typeof plan.bind> = plan.bind([
        { type: "opaque", name: "before", read: (): number => log.push("before") },
        { type: "seconds", name: "cue", value: 1 },
        { type: "selector", name: "arm", get value(): string { log.push("select"); return label; } },
        { type: "scalar", name: "x", get value(): number { log.push("read"); return Infinity; } },
      ], (): void => { log.push("event"); });
      if (label === "skip") {
        assert.ok(result.success);
        assert.deepEqual(log, ["before", "select", "event"]);
      } else {
        assert.ok(!result.success);
        assert.equal(result.errors[0]!.origin, label === "use" ? "parent read" : "decision");
        assert.deepEqual(log, label === "use" ? ["before", "select", "read"] : ["before", "select"]);
      }
    }
  });
