import assert from "node:assert/strict";
import { test } from "vitest";

import { carryMotion } from "../test/carryMotion";
import { readMotionState } from "./readMotionState";

test("a continuation numbers its holds on the requested side of each cut", () => {
  const original = carryMotion();
  const relation = original.relations[0]!;
  const motion = {
    ...original,
    relations: [{ ...relation, interval: { start: 0, end: 0.25 } }, relation],
    bodies: original.bodies.map((body) => ({
      ...body, placements: body.placements.map((one) => one.type === "held" ? { ...one, relation: 1 } : one),
    })),
  };
  for (const [second, side, active] of [
    [0.25, "left", false], [0.5, "left", false], [0.5, "right", true],
    [2.5, "left", true], [2.5, "right", false], [2.75, "left", false],
  ] as const) {
    const state = readMotionState({ motion, second, side });
    assert.equal(state.success, active);
    for (const i of [1, 3]) {
      const body = state.value.bodies[i]!;
      assert.equal(body.sample.type, "present");
      assert.equal(body.held?.relation ?? null, active ? 0 : null);
    }
    if (!state.success)
      assert.deepEqual(state.errors.map(({ kind, segments, value }) => [kind, segments, value]),
        [1, 3].map((body) => ["damaged", ["motion", "bodies", body, "placements", 0, "relation"], 1]));
  }
});
