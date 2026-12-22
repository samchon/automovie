import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanBinding as Binding,
  IAutoMovieMotionRootPolicy,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import { schedulePerformance } from "../performance/schedulePerformance";

const clock = registerPhaseClock({ register: (definition) => definition.execute });
const context: Context = {
  member: () => undefined, index: () => [], untracked: () => assert.fail(),
  size: () => assert.fail(), digest: (value) => JSON.stringify(value),
  service: (_, fn, input) => fn(input),
};
const axis: IAutoMovieMotionRootPolicy.IAxis = { motion: "stripped", origin: "preserveStart" };

/** A sway of two seconds, entered at film second 1. */
function sway(count: number | undefined, until?: IPerformanceCall["action"]["until"]): IPerformanceCall {
  function posture(x: number) {
    return { root: { x, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints: {} };
  }
  const binding: Binding<string, string> = {
    timing: { phases: [{ name: "out", length: 1 }, { name: "back", length: 1 }] },
    loop: { count, closure: "spread", root: { heading: axis, height: axis, ground: axis } },
    groups: { parts: [{ type: "poseKeys", props: { frame: "entry", keys: [
      { time: "out", posture: posture(0.1) }, { time: "back", posture: posture(0.3) }, { time: "end", posture: posture(0.1) },
    ] } }] },
  };
  return {
    performer: "a", ordinal: 0, index: 0,
    entry: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    action: {
      id: "sway", at: 1, until, program: { type: "reference", target: "program", id: "sway" },
      bindings: [{ type: "human", name: "actor", performer: "a", binding }],
    },
    program: {
      id: "sway", outputs: ["play"], children: [[]],
      parameters: [{ name: "actor", type: "human" }],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "parts" }], policy: {},
      } }],
    },
  };
}

function passes(call: IPerformanceCall): readonly (readonly [number, number, number])[] {
  const result = schedulePerformance(context, clock, ["a"], [call], []);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value.actions.map(({ occurrence, interval }) =>
    [occurrence.iterations.at(-1)!, interval.start, interval.end]);
}

function same(shown: readonly (readonly number[])[], expected: readonly (readonly number[])[]): void {
  assert.equal(shown.length, expected.length);
  for (const [i, row] of expected.entries()) for (const [j, value] of row.entries())
    assert.ok(nclose(shown[i]![j]!, value, 1e-12), `pass ${i}: ${shown[i]!.join(", ")}`);
}

test("a counted loop plays every pass, each from the end of the one before", () => {
  const call = sway(3);
  same(passes(call), [[0, 1, 3], [1, 3, 5], [2, 5, 7]]);
  const result = schedulePerformance(context, clock, ["a"], [call], []);
  assert.ok(result.success);
  // The first pass goes out to its opening key. A further one is entered on it.
  assert.deepEqual(result.value.humans!.map(({ opening }) => opening?.position.x), [undefined, 0.1, 0.1]);
});

test("a share of a counted loop is a share of all its passes", () => {
  // Three quarters of six seconds are 4.5 s, a quarter into the last pass.
  same(passes(sway(3, { type: "share", ratio: 0.75 })), [[0, 1, 3], [1, 3, 5], [2, 5, 5.5]]);
});

test("a loop without a count plays until its cue and ends on it", () => {
  same(passes(sway(undefined, { type: "instant", performer: "a", anchor: "sway", iterations: [2], name: "back", offset: 0.25 })),
    [[0, 1, 3], [1, 3, 5], [2, 5, 6.25]]);
});

test("a loop that nothing ends is refused", () => {
  for (const until of [undefined, { type: "share", ratio: 0.5 },
    { type: "instant", performer: "a", anchor: "sway", iterations: ["last"], name: "end" }] as const) {
    const refused = schedulePerformance(context, clock, ["a"], [sway(undefined, until)], []);
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.kind, "timing");
  }
});
