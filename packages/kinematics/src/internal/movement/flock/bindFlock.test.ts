import type { IAutoMovieMotionSpacingSteered as Flock } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindFlock } from "./bindFlock";

const occurrence = { root: "birds", path: ["flock"], iterations: [] };
const forward = { x: 0, y: 0, z: 1 };
const flock: Flock = {
  type: "steered", start: 0, end: 0.25, step: 0.25,
  repulsion: 1, attraction: 4, vision: 360, speed: 1, turn: 360, noise: 0, seed: "pair",
  agents: [-0.25, 0.25].map((x) => ({ at: { x, y: 0, z: 0 }, velocity: forward })),
};

test("repulsion and attraction use the same initial population for both turns", () => {
  for (const repulsion of [0, 1]) {
    const result = bindFlock(occurrence, { ...flock, repulsion }, () => assert.fail()).value;
    assert.ok(result.success);
    const [left, right] = result.value.bodies;
    const x: number = repulsion === 0 ? 0 : 0.5;
    assert.ok(Math.abs(right!.pose(2).root.position.x - x) < 1e-12);
    assert.ok(Math.abs(left!.pose(2).root.position.x + x) < 1e-12);
    assert.equal(left!.rate(-1)!.velocity.x, 0);
  }
});

test("a guide is prepared once and sampled once per step, regardless of seek order", () => {
  let reads: number = 0;
  const result = bindFlock(occurrence, { ...flock, repulsion: 0, lead: 1,
    start: undefined, end: undefined,
    goal: { type: "placement", placement: { position: forward, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  }, () => ({ success: true, value: {
    start: 2, end: 3, cycles: [], instants: [], rate: () => null, frame: () => null,
    pose: (time) => {
      ++reads;
      return { root: { position: { ...forward, z: time }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        links: {}, travels: {} };
    },
  } })).value;
  assert.ok(result.success);
  for (const body of result.value.bodies) {
    assert.ok(body.pose(3).root.position.z > 0.9);
    assert.equal(body.pose(2).root.position.z, 0);
  }
  assert.equal(reads, 4);
});

test("reject empty populations, inverted zones and unresolved clocks", () => {
  for (const change of [{ agents: [] }, { orientation: 0 }, { end: 0 }, { step: Number.MIN_VALUE }])
    assert.equal(bindFlock(occurrence, { ...flock, ...change }, () => assert.fail()).value.success, false);
});
