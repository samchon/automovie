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
