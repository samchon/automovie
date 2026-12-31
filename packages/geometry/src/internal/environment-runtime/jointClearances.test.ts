import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { add, subtract } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import { environmentFrame } from "./environmentFrame";
import { jointClearances } from "./jointClearances";

function obstacle(node: string, position: IAutoMovieVector3): IEnvironmentState.ISweeps["obstacles"][number] {
  const halfExtents = { x: 0.1, y: 0.1, z: 0.1 };
  return { node, bounds: { min: subtract(position, halfExtents), max: add(position, halfExtents) },
    box: { id: node, kind: "box", material: "wood", halfExtents, transform: environmentFrame(position) } };
}

const swing: IOpeningLeaf = { id: "leaf", carrier: null, origin: { x: 0, y: 0, z: 0 }, width: 1, height: 2,
  pivot: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 1, z: 0 }, range: [0, 90] };

test("counts remote shape visits once across many local swings", () => {
  for (const count of [16, 32]) {
    let reads = 0;
    const remote = Array.from({ length: count }, (_, i) => {
      const item = obstacle("far/" + i, { x: i + 5, y: 1, z: 0 });
      return { ...item, get bounds() { ++reads; return item.bounds; } };
    });
    const leaves = Array.from({ length: count }, (_, i) =>
      ({ placement: "door/" + i, leaf: swing, frame: environmentFrame() }));
    const obstacles = [...remote, obstacle("corner", { x: 0.5, y: 1, z: -0.5 })];
    const hits = jointClearances({ leaves, obstacles });
    assert.deepEqual(hits.map((hit) => hit.placement), leaves.map((leaf) => leaf.placement));
    assert.equal(reads, count);
  }
});

test("a swing reports the first corner contact, ignores vertical separation and preserves placement order", () => {
  const leaves = [{ placement: "house/door", leaf: swing, frame: environmentFrame() }];
  const obstacles = [obstacle("corner", { x: 0.5, y: 1, z: -0.5 }), obstacle("high", { x: 0.5, y: 5, z: -0.5 }),
    obstacle("rest", { x: 0.5, y: 1, z: 0 }), obstacle("behind", { x: 0.5, y: 1, z: 0.5 })];
  const result = jointClearances({ leaves, obstacles });
  assert.deepEqual(result.map((r) => r.node), ["corner", "rest"]);
  const first = result[0]!;
  assert.deepEqual([first.placement, first.joint], ["house/door", "leaf"]);
  assert.ok(first.basis === "exact" && Math.abs(first.blockedAt * Math.PI / 180 - Math.atan2(0.4, 0.6)) < 1e-12);
  assert.equal(result[1]!.blockedAt, 0);
});

test("a leaf meets a built solid once, but not the walls that hold it nor the floor under it", () => {
  const door = { placement: "house/door", leaf: swing, frame: environmentFrame(), within: ["house/walls/1"] };
  const floor = { ...obstacle("house/floor", { x: 0.5, y: -0.1, z: -0.5 }) };
  const [near, far] = [obstacle("house/walls/12", { x: 0.5, y: 1, z: -0.5 }), obstacle("house/walls/12", { x: 0.3, y: 1, z: -0.8 })];
  const obstacles = [obstacle("house/walls/1/0", { x: 0.5, y: 1, z: 0 }), floor, far, near,
    { ...obstacle("house/round", { x: 0.5, y: 1, z: -0.5 }), box: null }];
  const [wall, round, ...others] = jointClearances({ leaves: [door], obstacles });
  assert.equal(others.length, 0);
  assert.ok(wall?.node === "house/walls/12" && wall.basis === "exact");
  assert.ok(Math.abs(wall.blockedAt * Math.PI / 180 - Math.atan2(0.4, 0.6)) < 1e-12);
  assert.deepEqual([round?.node, round?.basis, round?.blockedAt], ["house/round", "bounds", null]);
});

test("a leaf on another leaf is bounded over the travel of both", () => {
  const riding = { placement: "house/door", leaf: { ...swing, id: "far", carrier: "leaf" }, frame: environmentFrame({ x: 1, y: 0, z: 0 }),
    carriers: [{ leaf: swing, frame: environmentFrame() }] };
  const [hit, ...others] = jointClearances({ leaves: [riding], obstacles: [obstacle("near", { x: 0, y: 1, z: -1.9 }), obstacle("off", { x: 0, y: 1, z: -3 })] });
  assert.deepEqual([hit?.node, hit?.basis, hit?.blockedAt, others.length], ["near", "bounds", null, 0]);
});

test("horizontal slides report signed metres and a vertical hatch reports only bounds", () => {
  const obstacles = [obstacle("box", { x: 2.1, y: 1, z: 0 })];
  const leaf: IOpeningLeaf = { ...swing, pivot: null, range: [-2, 0], axis: { x: -1, y: 0, z: 0 } };
  const door = { placement: "house/door", leaf, frame: environmentFrame() };
  const [hit] = jointClearances({ leaves: [door], obstacles });
  assert.ok(hit?.basis === "exact" && Math.abs(hit.blockedAt + 1) < 1e-12);
  const hatch: IOpeningLeaf = { ...swing, pivot: null, range: [0, 2] };
  const [warning] = jointClearances({ leaves: [{ ...door, leaf: hatch }],
    obstacles: [obstacle("top", { x: 0.5, y: 3, z: 0 })] });
  assert.equal(warning?.basis, "bounds");
  assert.equal(warning?.blockedAt, null);
});
