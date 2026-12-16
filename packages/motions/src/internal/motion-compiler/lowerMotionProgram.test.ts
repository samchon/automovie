import type { IAutoMovieMotionDefinition, IAutoMovieMotionHumanPreparedCuts, IAutoMovieMotionProgramError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionProgram } from "./compileMotionProgram";
import { lowerHumanComposition } from "./composition/lowerHumanComposition";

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
