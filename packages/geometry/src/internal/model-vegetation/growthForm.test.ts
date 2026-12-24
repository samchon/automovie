import assert from "node:assert/strict";
import { test } from "vitest";

import { growthForm } from "./growthForm";

const trunk = { length: 2, radius: 0.25, taper: 0.5, gnarl: 0, twist: 0, sections: 2, sides: 4 };
const shape = { type: "growth", seed: 12, fit: { height: 4, radius: 0.1 }, levels: [
  { ...trunk, goesOn: true, bears: { count: 3, start: 0.5, angle: 50 } },
  { ...trunk, radius: 0.4, length: 1, gnarl: 0.75 },
] } as const;
const wide = (width: number) => ({ ...shape, fit: { ...shape.fit, width } });

test("a limb that goes on keeps its continuation, girth and twig stations under independent width fitting", (): void => {
  const tree = growthForm(wide(3));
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
  assert.deepEqual(tree, growthForm(wide(3)));
  assert.notDeepEqual(tree.twigs, growthForm({ ...wide(3), seed: 13 }).twigs);
});

test("a limb that runs out to a point has one terminal pole and no zero-area cap triangles", (): void => {
  const leader = growthForm({ ...shape, levels: [{ ...trunk, taper: 1 }] });
  assert.ok(leader.geometry.type === "mesh");
  assert.equal(leader.geometry.mesh.indices!.length, 4 * 9);
  assert.deepEqual(leader.geometry.mesh.positions.slice(-3), [0, 4, 0]);
  assert.throws(() => growthForm(wide(0.1)));
  // Half as wide as its trunk, the tree is told and grows to its height as without a width.
  const told: string[] = [];
  assert.deepEqual(growthForm(wide(0.1), (field) => told.push(field)), growthForm(shape));
  assert.deepEqual(told, ["rule"]);
  assert.throws(() => growthForm({ ...shape, levels: [
    { ...trunk, bears: { count: 0xffffffff, start: 0, angle: 20 } }, trunk,
  ] }));
});

test("a limb is shorter by the share of the way to the end at which it stands", (): void => {
  const lengths = (shorter?: number): number[] => {
    const levels = [
      { ...trunk, taper: 1, bears: { count: 8, start: 0, angle: 90, ...(shorter !== undefined && { shorter }) } },
      { ...trunk, length: 1, radius: 0.4 },
    ];
    const { branches, scale } = growthForm({ ...shape, levels }).twigs!;
    return branches.map((rows) => {
      const [a, b] = [rows[0]!.translation, rows.at(-1)!.translation];
      // The place on the trunk, as a share of its 2 units, and the length of the limb there.
      return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / scale - (1 - (shorter ?? 0) * a.y / scale / 2);
    });
  };
  for (const shorter of [undefined, 0.4, 1])
    for (const miss of lengths(shorter)) assert.ok(Math.abs(miss) < 1e-12, `${shorter}: ${miss}`);
});

test("a growth without a size to fit keeps its levels in metres", (): void => {
  const { fit: _fit, ...rule } = shape;
  const tree = growthForm({ ...rule, levels: [{ ...trunk, taper: 1 }] });
  assert.ok(tree.geometry.type === "mesh");
  assert.equal(tree.geometry.mesh.positions[0], 0.25);
  assert.deepEqual(tree.geometry.mesh.positions.slice(-3), [0, 2, 0]);
  assert.equal(tree.twigs!.scale, 1);
});
