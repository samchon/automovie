import type { IAutoMovieCompilerQueryContext as Context } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceCall } from "./IPerformanceCall";
import { registerPhaseClock } from "./registerPhaseClock";
import { schedulePerformance } from "./schedulePerformance";

const clock = registerPhaseClock({ register: (definition) => definition.execute });
const context: Context = {
  member: () => undefined, index: () => [], untracked: () => assert.fail(),
  size: () => assert.fail(), digest: (value) => JSON.stringify(value),
  service: (_, fn, input) => fn(input),
};

function signal(entity: string, cut?: number): IPerformanceCall {
  return {
    performer: "rider", ordinal: 0, index: 0,
    action: {
      id: "aid", at: 1, until: cut === undefined ? undefined : { type: "share", ratio: cut },
      program: { type: "reference", target: "program", id: "signal" },
      bindings: [{ type: "human", name: "actor", performer: "rider", binding: {
        groups: { signals: [
          { type: "cue", props: { entity, time: "aid", name: "legAid" } },
          { type: "cue", props: { entity, time: "sit", name: "legAid" } },
          { type: "cue", props: { entity, time: "end", name: "halt" } },
        ] },
      } }],
    },
    program: {
      id: "signal", outputs: ["play"], children: [[]], parameters: [{ name: "actor", type: "human" }],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "sequence", props: { phases: [
          { name: "sit", length: 0.5 }, { name: "aid", length: 0.5 },
        ] } },
        base: { type: "entered", props: {} }, parts: [{ type: "inputs", name: "signals" }], policy: { decisive: "aid" },
      } }],
    },
  };
}

test("placed cues follow authored indices in film order and stop at the cut", () => {
  const authored = { track: "horse", event: "legAid", index: 0, filmSecond: 1.75 };
  for (const cut of [undefined, 0.5]) {
    const result = schedulePerformance(context, clock, ["rider", "horse"], [signal("horse", cut)], [authored]);
    assert.ok(result.success);
    assert.deepEqual(result.value.cues, [authored, { ...authored, index: 1, filmSecond: 1 },
      ...(cut ? [] : [{ ...authored, index: 2, filmSecond: 1.5 }])]);
  }
  assert.equal(schedulePerformance(context, clock, ["rider"], [signal("horse")], []).success, false);
});

test("cue latency uses one keyed response and only the corresponding preparatory word", () => {
  const cue = { track: "officer", event: "fire", index: 0, filmSecond: 2 };
  const warning = { ...cue, event: "fireCaution", filmSecond: 1 };
  const input = signal("horse");
  function response(latency: "reaction" | { mean: number; spread: number }, seed?: string,
    warnings: (typeof cue)[] = [], anticipation = 1) {
    const at = { type: "cue", track: "officer", event: "fire", index: 0, latency, offset: 0.25 } as const;
    let reads = 0;
    const result = schedulePerformance(context, clock, ["rider", "horse"], [
      { ...input, action: { ...input.action, at } },
    ], [cue, ...warnings], { performers: [{ id: "rider", get seed() { ++reads; return seed; },
      profile: { proficiency: { type: "level", level: "novice", axes: { anticipation } } },
    }], props: [] });
    assert.equal(reads, latency !== "reaction" && latency.spread === 0 ? 0 : 1);
    return result.success ? result.value.actions[0]!.interval.start : null;
  }
  const onset = response("reaction", "company");
  assert.ok(onset && onset >= 2.35);
  assert.equal(response("reaction", "company"), onset);
  assert.notEqual(response("reaction", "other"), onset);
  assert.equal(response("reaction", "company", [{ ...warning, index: 1 }]), onset);
  assert.equal(response("reaction", "company", [warning], 0), onset);
  assert.ok(Math.abs(response("reaction", "company", [warning])! - Math.max(2.35, onset - 0.05)) < 1e-14);
  assert.equal(response("reaction"), null);
  assert.equal(response({ mean: 0.25, spread: 0 }), 2.5);
  assert.equal(response({ mean: 0.25, spread: -1 }, "company"), null);
  assert.equal(response({ mean: 0.25, spread: 1 }), null);
});
