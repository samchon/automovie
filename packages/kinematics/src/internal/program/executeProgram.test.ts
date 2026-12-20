import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionPreparedClock,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionProgram } from "./IMotionProgram";
import type { IProgramServices } from "./IProgramServices";
import { executeProgram } from "./executeProgram";
import { prepareProgramClock } from "./prepareProgramClock";

const pure: IProgramServices = {
  evaluate: () => assert.fail("A scalar operation must not invoke a domain solver."),
};

const increment: IMotionProgram = {
  id: "increment",
  parameters: [
    { name: "n", type: "scalar" },
    { name: "t", type: "seconds", clock: "film", default: 1 },
  ],
  commands: [
    { type: "read", id: "read", input: "n" },
    { type: "emit", id: "event", name: "tick", instant: "t" },
    { type: "compute", id: "result", operator: "add",
      left: { type: "slot", slot: "read" }, right: { type: "value", value: 1 } },
  ],
  children: [[], [], []],
  outputs: ["result", "event"],
};

test("a carried repeat observes each effect and retains its final port before a refusal", () => {
  const program: IMotionProgram = {
    id: "root", parameters: [{ name: "count", type: "scalar" }],
    commands: [
      { type: "read", id: "read", input: "count" },
      { type: "repeat", id: "loop", count: { type: "slot", slot: "read" }, carry: "n",
        body: { type: "call", definition: { type: "reference", target: "program", id: "increment" },
          bindings: [{ type: "slot", slot: "read", target: "n" }], port: "result" } },
      { type: "check", id: "limit", input: { type: "slot", slot: "loop" }, minimum: 0, maximum: 4 },
    ],
    children: [[], [increment], []], outputs: ["loop"],
  };
  const events: IAutoMovieMotionEmitOutput[] = [];
  const result: ReturnType<typeof executeProgram> = executeProgram(
    program, [{ name: "count", type: "scalar", value: 3 }], pure, (event) => events.push(event),
  );
  assert.ok(!result.success && result.errors[0]!.kind === "range");
  assert.deepEqual(events.map((event) => event.occurrence.iterations), [[0], [1], [2]]);
  assert.ok(result.value?.[0]?.type === "scalar" && nclose(result.value[0].value, 6, 0));
  const again: ReturnType<typeof executeProgram> = executeProgram(program,
    [{ name: "count", type: "scalar", value: 2 }], pure);
  assert.ok(again.success && again.value[0]?.type === "scalar" && nclose(again.value[0].value, 4, 0));
  assert.throws(() => executeProgram(program, [{ name: "count", type: "scalar", value: 2 }],
    pure, () => { throw new Error("stop observing"); }), /stop observing/);
});

test("projection retains exact paired landmarks and one-sided rates", () => {
  const cuts: number[] = [0, 0.1, 1];
  const clock: IAutoMovieMotionPreparedClock | null = prepareProgramClock(cuts, { offset: 100, scale: 2 });
  assert.ok(clock);
  cuts[1] = 0.5;
  assert.ok(nclose(clock.time(clock.projected[1]!), 0.1, 0));
  assert.equal(clock.read("both")(100).rate, undefined);
  assert.ok(nclose(clock.read("after")(100).rate!, 0.5, 0));
  assert.ok(nclose(clock.read("after")(102).rate!, 0, 0));
  assert.ok(nclose(clock.time(Infinity), 1, 0));
  assert.equal(prepareProgramClock([0, 1], { offset: 2 ** 54, scale: 1 }), null);
});

test("an unused scalar port cannot force a missing argument", () => {
  const result: ReturnType<typeof executeProgram> = executeProgram(
    { ...increment, outputs: ["event"] }, [], pure,
  );
  assert.ok(result.success && result.value[0]?.type === "emit");
});

test("a bounded scalar is checked only when its port is reached", () => {
  const bounded: IMotionProgram = {
    ...increment, parameters: [{ name: "n", type: "scalar", maximum: 2 }, increment.parameters[1]!],
  };
  const binding = [{ type: "scalar", name: "n", value: 3 }] as const;
  assert.ok(executeProgram({ ...bounded, outputs: ["event"] }, binding, pure).success);
  const result = executeProgram(bounded, binding, pure);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0]!.value, 3);
  assert.deepEqual(result.errors[0]!.segments, ["bindings", 0, "value"]);
});
