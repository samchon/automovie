import type { IAutoMovieMotionCall, IAutoMovieMotionDefinition, IAutoMovieMotionHumanPreparedCuts, IAutoMovieMotionProgramError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionProgram } from "./compileMotionProgram";
import { lowerHumanComposition } from "./composition/lowerHumanComposition";

test("a live action verdict controls a scalar even when both alternatives contain only constants", (): void => {
  function arm(value: number): IAutoMovieMotionCall {
    return {
      type: "call", source: "route", bindings: [], port: 0,
      definition: {
        name: "duration", parameters: [], outputs: [0],
        commands: [{ type: "compute", source: "constant", operator: "add",
          left: { type: "value", value }, right: { type: "value", value: 0 } }],
      },
    };
  }
  const result: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
    name: "entry", parameters: [{ type: "human", name: "actor" }], outputs: [2],
    commands: [
      { type: "compose", source: "pause", input: "actor", law: {
        type: "human", timing: { type: "sequence", props: { phases: [{ name: "wait", length: 1, fixed: true }] } },
        base: { type: "entered", props: {} }, parts: [], policy: {},
      } },
      { type: "choice", source: "continue", selector: { type: "outcome", slot: 0 },
        labels: ["accepted", "refused"],
        cases: [{ label: "accepted", call: arm(1) }, { label: "refused", call: arm(2) }] },
      { type: "call", source: "fixed duration", port: 0,
        bindings: [{ type: "slot", slot: 1, target: "seconds" }],
        definition: { name: "fixed", parameters: [{ type: "scalar", name: "seconds" }],
          commands: [{ type: "read", input: "seconds", source: "consume" }], outputs: [0] } },
    ],
  }] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionProgramError): string => error.path),
    ["roots[0].commands[2].bindings[0].slot"]);
});

test("only a repeated live return feeds a fixed input on the next iteration", (): void => {
  const body: IAutoMovieMotionCall = {
    type: "call", source: "advance", port: 0,
    bindings: [{ type: "input", source: "seed", target: "state" }, { type: "input", source: "sample", target: "read" }],
    definition: {
      name: "step", parameters: [{ type: "scalar", name: "state" }, { type: "opaque", name: "read" }],
      commands: [{ type: "read", source: "previous", input: "state" },
        { type: "opaque", source: "observe", input: "read" },
        { type: "compute", source: "sum", operator: "add", left: { type: "slot", slot: 0 }, right: { type: "slot", slot: 1 } }],
      outputs: [2, 0],
    },
  };
  for (const [count, port] of [[1, 0], [2, 1], [2, 0]] as const) {
    const result: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
      name: "loop", parameters: [{ type: "scalar", name: "seed" }, { type: "opaque", name: "sample" }],
      commands: [{ type: "repeat", source: "advance", count: { type: "value", value: count }, carry: "state",
        body: { ...body, port } }], outputs: [0],
    }] });
    if (count === 2 && port === 0) {
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error: IAutoMovieMotionProgramError): string => error.path),
        ["roots[0].commands[0].carry"]);
    } else {
      assert.ok(result.success);
      let reads: number = 0;
      const bound: ReturnType<typeof result.value.bind> = result.value.bind([
        { type: "scalar", name: "seed", value: 3 }, { type: "opaque", name: "sample", read: (): number => ++reads },
      ]);
      assert.ok(bound.success && bound.value[0]?.type === "scalar");
      assert.equal(bound.value[0].value, port === 0 ? 4 : 3);
      assert.equal(reads, count);
    }
  }
});

test("inspection leaves the human policy dormant until the first request for its reader", () => {
  let scans: number = 0;
  const cuts: IAutoMovieMotionHumanPreparedCuts = new Proxy<IAutoMovieMotionHumanPreparedCuts>({}, {
    ownKeys(target): (string | symbol)[] {
      ++scans;
      return Reflect.ownKeys(target);
    },
  });
  const plan: ReturnType<typeof lowerHumanComposition> = lowerHumanComposition({
    type: "human", timing: { type: "summary", index: 0 },
    base: { type: "prepared", index: 0 }, parts: [], policy: { interrupts: cuts },
  });
  assert.ok(plan.signatures.length > 0);
  assert.equal(scans, 0);
  assert.equal(plan.prepare, plan.prepare);
  assert.equal(scans, 1);
});

test("a live observation cannot become a fixed scalar argument through arithmetic or a port", () => {
  const reader: IAutoMovieMotionDefinition = {
    name: "sample", parameters: [{ type: "opaque", name: "reader" }],
    commands: [
      { type: "opaque", source: "observe", input: "reader" },
      { type: "compute", source: "scale", operator: "multiply",
        left: { type: "slot", slot: 0 }, right: { type: "value", value: 2 } },
      { type: "read", source: "fixed", input: "seed" },
    ], outputs: [1, 2],
  };
  const root: IAutoMovieMotionDefinition = {
    name: "outer", parameters: [...reader.parameters, { type: "scalar", name: "seed" }],
    commands: [], outputs: [1],
  };
  let reads: number = 0;
  for (const port of [1, 0]) {
    const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{ ...root, commands: [
      { type: "call", source: "source", port, definition: { ...reader, parameters: root.parameters },
        bindings: [{ type: "input", source: "reader", target: "reader" },
          { type: "input", source: "seed", target: "seed" }] },
      { type: "call", source: "fixed argument", port: 0,
        bindings: [{ type: "slot", slot: 0, target: "x" }],
        definition: { name: "fixed", parameters: [{ type: "scalar", name: "x" }],
          commands: [{ type: "read", input: "x", source: "consume" }], outputs: [0] } },
    ] }] });
    if (port === 0) {
      assert.equal(plan.success, false);
      assert.deepEqual(plan.errors.map((error: IAutoMovieMotionProgramError) => error.path),
        ["roots[0].commands[1].bindings[0].slot"]);
    } else {
      assert.ok(plan.success);
      for (const value of [3, 5]) {
        const bound: ReturnType<typeof plan.value.bind> = plan.value.bind([{ type: "opaque", name: "reader", read: (): number => ++reads },
          { type: "scalar", name: "seed", value }]);
        assert.ok(bound.success && bound.value[0]?.type === "scalar");
        assert.equal(bound.value[0].value, value);
      }
    }
  }
  assert.equal(reads, 2);
});
