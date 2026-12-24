import assert from "node:assert/strict";
import { test } from "vitest";

import { growthForm } from "./growthForm";

const trunk = { length: 2, radius: 0.25, taper: 0.5, gnarl: 0, twist: 0, sections: 2, sides: 4 };
const shape = { type: "growth", seed: 12, habit: "fork", height: 4, radius: 0.1, levels: [
  { ...trunk, bears: { count: 3, start: 0.5, angle: 50 } },
  { ...trunk, radius: 0.4, length: 1, gnarl: 0.75 },
] } as const;

test("a fork retains its continuation, girth and twig stations under independent width fitting", (): void => {
  const tree = growthForm({ ...shape, width: 3 });
  assert.ok(tree.geometry.type === "mesh");
  assert.equal(tree.volume, 0);
  assert.equal(tree.solid, undefined);
  const { positions, indices } = tree.geometry.mesh;
  assert.equal(positions[0], 0.1);
  assert.equal(indices!.length, 5 * 2 * 4 * 6);
  assert.equal(tree.twigs!.branches.length, 4);
  assert.deepEqual(tree.twigs!.branches[0]![0]!.translation, { x: 0, y: 2 * tree.twigs!.scale, z: 0 });
  let height = 0;
  let radius = 0;
  for (let i = 0; i < positions.length; i += 3) {
    height = Math.max(height, positions[i + 1]!);
    radius = Math.max(radius, Math.hypot(positions[i]!, positions[i + 2]!));
  }
  assert.ok(Math.abs(height - 4) < 1e-12 && Math.abs(radius - 1.5) < 1e-12);
  assert.deepEqual(tree, growthForm({ ...shape, width: 3 }));
  assert.notDeepEqual(tree.twigs, growthForm({ ...shape, width: 3, seed: 13 }).twigs);
});

test("a leader has one terminal pole and no zero-area cap triangles", (): void => {
  const leader = growthForm({ ...shape, habit: "leader", levels: [trunk] });
  assert.ok(leader.geometry.type === "mesh");
  assert.equal(leader.geometry.mesh.indices!.length, 4 * 9);
  assert.deepEqual(leader.geometry.mesh.positions.slice(-3), [0, 4, 0]);
  assert.throws(() => growthForm({ ...shape, width: 0.1 }));
  // Half as wide as its trunk, the tree is told and grows to its height as without a width.
  const told: string[] = [];
  assert.deepEqual(growthForm({ ...shape, width: 0.1 }, (field) => told.push(field)), growthForm(shape));
  assert.deepEqual(told, ["width"]);
  assert.throws(() => growthForm({ ...shape, levels: [
    { ...trunk, bears: { count: 0xffffffff, start: 0, angle: 20 } }, trunk,
  ] }));
});
