import type { IAutoMovieCompilerQueryContext as Context, IAutoMovieMotionHumanBinding as Binding } from "@automovie/interface";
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

function call(performer: string, binding: Binding<string, string>, at: number): IPerformanceCall {
  return {
    performer, ordinal: 0, index: performer === "a" ? 0 : 1,
    action: {
      id: "act", at, program: { type: "reference", target: "program", id: "pick" },
      bindings: [{ type: "human", name: "actor", performer, binding }],
    },
    program: {
      id: "pick", outputs: ["play"], children: [[]],
      parameters: [{ name: "actor", type: "human" }],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "parts" }], policy: {},
      } }],
    },
  };
}

test("holder selection sees a later-listed performer's closure at the entry seam", () => {
  const a = call("a", { sided: {
    by: { type: "holder", prop: "load", of: "b" },
    left: { timing: { phases: [{ name: "wait", length: 3 }] }, groups: { parts: [] } },
    right: { timing: { phases: [{ name: "wait", length: 1 }] }, groups: { parts: [] } },
  } }, 1);
  const b = call("b", { timing: { phases: [{ name: "take", length: 1 }] },
    groups: { parts: [{ type: "gripOn", props: {
      target: { type: "site", entity: "load", site: "handle" }, side: "left", time: "end", take: true,
    } }] } }, 0);
  for (const calls of [[a, b], [b, a]]) {
    const result = schedulePerformance(context, clock, ["a", "b"], calls, [], {
      performers: [{ id: "a" }, { id: "b" }], props: [{ id: "load" }],
    });
    assert.ok(result.success);
    assert.equal(result.value.actions.find((row) => row.performer === "a")?.interval.end, 4);
  }
});

test("a loaded hand omits its free gesture while retaining its custody branch", () => {
  const cue = { type: "cue", props: { entity: "a", name: "signal", time: "hold" } } as const;
  const a = call("a", { timing: { phases: [{ name: "hold", length: 1 }] }, groups: { parts: [
    { type: "freeHand", side: "right", operation: cue },
    { type: "holdsProp", prop: "load", side: "right", operation: cue },
  ] } }, 0);
  const result = schedulePerformance(context, clock, ["a"], [a], [], {
    performers: [{ id: "a" }], props: [{ id: "load", held: { subject: "a", side: "right", site: "handle" } }],
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.humans?.[0]?.parts.map((part) => part.type), ["entered", "cue"]);
});
