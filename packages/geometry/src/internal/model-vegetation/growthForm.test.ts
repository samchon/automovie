import type { IAutoMovieModelShapePattern } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGrowthRule } from "./IGrowthRule";
import { growthForm } from "./growthForm";

const limb = { length: 2, taper: 0.5, gnarl: 0, twist: 0, sections: 2, sides: 4 } as const;
const trunk: IAutoMovieModelShapePattern.IRoundLimb = { ...limb,
  bears: [{ limb: "bough", count: 3, start: 0.5, angle: 50, radius: 0.4 }, { limb: "bough", start: 1 }] };
const shape: IGrowthRule = { seed: 12, first: "trunk", radius: 0.25, rounds: 2, fit: { height: 4, radius: 0.1 },
  limbs: { trunk, bough: { ...limb, length: 1, gnarl: 0.75 } } };
const wide = (width: number): IGrowthRule => ({ ...shape, fit: { height: 4, radius: 0.1, width } });
const close = (values: ArrayLike<number>, expected: readonly number[]): void => {
  assert.equal(values.length, expected.length);
  for (const [i, value] of expected.entries()) assert.ok(Math.abs(values[i]! - value) < 1e-12, `${i}: ${values[i]}`);
};

test("a limb that is carried on keeps its girth and twig stations under independent width fitting", (): void => {
  const tree = growthForm(wide(3));
  assert.ok(tree.geometry.type === "mesh");
  assert.equal(tree.volume, 0);
  assert.equal(tree.solid, undefined);
  const { positions, indices } = tree.geometry.mesh;
  assert.equal(positions[0], 0.1);
  assert.equal(indices!.length, 5 * 2 * 4 * 6);
  const { branches, scale } = tree.twigs!;
  assert.deepEqual(branches.map(({ limb: name, last }) => [name, last]),
    [["trunk", false], ["bough", true], ["bough", true], ["bough", true], ["bough", true]]);
  const { x, y, z } = branches[4]!.stations[0]!.translation;
  close([x, y, z], [0, 2 * scale, 0]);
  let height = 0;
  let radius = 0;
  for (let i = 0; i < positions.length; i += 3) {
    height = Math.max(height, positions[i + 1]!);
    radius = Math.max(radius, Math.hypot(positions[i]!, positions[i + 2]!));
  }
  close([height, radius], [4, 1.5]);
  assert.deepEqual(tree, growthForm(wide(3)));
  assert.notDeepEqual(tree.twigs, growthForm({ ...wide(3), seed: 13 }).twigs);
});

test("a limb that runs out to a point has one terminal pole and no zero-area cap triangles", (): void => {
  const leader = growthForm({ ...shape, limbs: { trunk: { ...limb, taper: 1 } } });
  assert.ok(leader.geometry.type === "mesh");
  assert.equal(leader.geometry.mesh.indices!.length, 4 * 9);
  close(leader.geometry.mesh.positions.slice(-3), [0, 4, 0]);
  assert.throws(() => growthForm(wide(0.1)));
  // Half as wide as its trunk, the tree is told and grows to its height as without a width.
  const told: string[] = [];
  assert.deepEqual(growthForm(wide(0.1), (field) => told.push(field)), growthForm(shape));
  assert.deepEqual(told, ["fit.width"]);
  assert.throws(() => growthForm({ ...shape, limbs: { ...shape.limbs,
    trunk: { ...limb, bears: [{ limb: "bough", count: 0xffffffff, angle: 20 }] } } }));
});

test("a limb is shorter by the share of the way to the end at which it stands", (): void => {
  for (const shorter of [undefined, 0.4, 1]) {
    const { branches, scale } = growthForm({ ...shape, limbs: { bough: { ...limb, length: 1 }, trunk: { ...limb, taper: 1,
      bears: [{ limb: "bough", count: 8, angle: 90, radius: 0.4, ...(shorter !== undefined && { shorter }) }] } } }).twigs!;
    const boughs = branches.filter(({ limb: name }) => name === "bough");
    assert.equal(boughs.length, 8);
    for (const { stations } of boughs) {
      const [a, b] = [stations[0]!.translation, stations.at(-1)!.translation];
      // The place on the trunk, as a share of its 2 units, and the length of the limb there.
      const miss: number = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / scale - (1 - (shorter ?? 0) * a.y / scale / 2);
      assert.ok(Math.abs(miss) < 1e-12, `${shorter}: ${miss}`);
    }
  }
});

test("a growth without a size to fit keeps its limbs in metres", (): void => {
  const { fit: _fit, ...rule } = shape;
  const tree = growthForm({ ...rule, limbs: { trunk: { ...limb, taper: 1 } } });
  assert.ok(tree.geometry.type === "mesh");
  assert.equal(tree.geometry.mesh.positions[0], 0.25);
  close(tree.geometry.mesh.positions.slice(-3), [0, 2, 0]);
  assert.equal(tree.twigs!.scale, 1);
});
