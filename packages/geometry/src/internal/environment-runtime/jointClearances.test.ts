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
