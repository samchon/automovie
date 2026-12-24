import type { IAutoMovieMovablePanel, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { add, subtract } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { openingClearances } from "./openingClearances";

function obstacle(node: string, position: IAutoMovieVector3): IEnvironmentState.ISweeps["obstacles"][number] {
  const halfExtents = { x: 0.1, y: 0.1, z: 0.1 };
  return { node, bounds: { min: subtract(position, halfExtents), max: add(position, halfExtents) },
    box: { id: node, kind: "box", material: "wood", halfExtents, transform: environmentFrame(position) } };
}

const panel: IAutoMovieMovablePanel = { id: "leaf", element: "door", width: 1, height: 2,
  motion: { kind: "revolute", pivot: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 1, z: 0 }, min: 0, max: Math.PI / 2 } };

test("a swing reports the first corner contact, ignores vertical separation and preserves placement order", () => {
  const panels = [{ building: "house", opening: "door", leaf: panel, frame: environmentFrame() }];
  const obstacles = [obstacle("corner", { x: 0.5, y: 1, z: -0.5 }), obstacle("high", { x: 0.5, y: 5, z: -0.5 }),
    obstacle("rest", { x: 0.5, y: 1, z: 0 }), obstacle("behind", { x: 0.5, y: 1, z: 0.5 })];
  const result = openingClearances({ panels, obstacles });
  assert.deepEqual(result.map((r) => r.node), ["corner", "rest"]);
  const first = result[0]!;
  assert.ok(first.basis === "exact" && Math.abs(first.blockedAt - Math.atan2(0.4, 0.6)) < 1e-12);
  assert.equal(result[1]!.blockedAt, 0);
});

test("a leaf on another leaf is bounded over the travel of both", () => {
  const { motion } = panel;
  const riding = { building: "house", opening: "door", leaf: { ...panel, id: "far" }, frame: environmentFrame({ x: 1, y: 0, z: 0 }),
    carriers: [{ motion, frame: environmentFrame() }] };
  const [hit, ...others] = openingClearances({ panels: [riding], obstacles: [obstacle("near", { x: 0, y: 1, z: -1.9 }), obstacle("off", { x: 0, y: 1, z: -3 })] });
  assert.deepEqual([hit?.node, hit?.basis, hit?.blockedAt, others.length], ["near", "bounds", null, 0]);
});

test("horizontal slides report signed metres and a vertical hatch reports only bounds", () => {
  const obstacles = [obstacle("box", { x: 2.1, y: 1, z: 0 })];
  const leaf: IAutoMovieMovablePanel = { ...panel, motion: { kind: "prismatic", min: -2, max: 0, axis: { x: -1, y: 0, z: 0 } } };
  const door = { building: "house", opening: "door", leaf, frame: environmentFrame() };
  const [hit] = openingClearances({ panels: [door], obstacles });
  assert.ok(hit?.basis === "exact" && Math.abs(hit.blockedAt + 1) < 1e-12);
  const hatch: IAutoMovieMovablePanel = { ...panel, motion: { kind: "prismatic", min: 0, max: 2, axis: { x: 0, y: 1, z: 0 } } };
  const [warning] = openingClearances({ panels: [{ ...door, leaf: hatch }],
    obstacles: [obstacle("top", { x: 0.5, y: 3, z: 0 })] });
  assert.equal(warning?.basis, "bounds");
  assert.equal(warning?.blockedAt, null);
});
