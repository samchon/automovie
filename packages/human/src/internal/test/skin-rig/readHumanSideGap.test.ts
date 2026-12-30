import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanSideGap } from "./readHumanSideGap";

test("the common slab keeps a piercing at the trunk even when both limb vertices are outside", () => {
  // Face zero is farther left. The two mixed faces cross with no limb vertex on the other face.
  const xyz = [9, 0, 0, 9, 1, 0, 9, 0, 1, 3, 0, 0, -1, 2, 0, -1, -2, 0, -3, 0, 0, 1, 0, 2, 1, 0, -2];
  const indices = Uint32Array.from({ length: 9 }, (_, i) => i);
  const owners = Int32Array.of(1, 1, 1, 1, 0, 0, 2, 0, 0);
  const measure = (shift: number) => readHumanSideGap(indices, owners, 1, 2,
    (v, k) => xyz[3 * v + k]! + (v >= 6 && k === 0 ? shift : 0));
  assert.deepEqual(measure(-3), { gap: 1, pairs: 0 });
  assert.equal(measure(-2).pairs, 0);
  assert.deepEqual(measure(0), { gap: -2, pairs: 1, first: { left: 3, right: 6, coplanar: false } });
});

test("the common slab counts coplanar overlap but a shared edge alone never pierces", () => {
  const owners = Int32Array.of(1, 0, 0, 2);
  const indices = Uint32Array.of(0, 1, 2, 3, 2, 1);
  const xyz = [2, 0, 0, 0, 2, 0, 0, -2, 0, -2, 0, 0];
  const measure = () => readHumanSideGap(indices, owners, 1, 2, (v, k) => xyz[3 * v + k]!);
  assert.equal(measure().pairs, 0);
  xyz[9] = 1;
  assert.deepEqual(measure(), { gap: -1, pairs: 1, first: { left: 0, right: 3, coplanar: true } });
});

test("a face on the seam of both limbs never crosses itself but still meets a fold beside it", () => {
  const owners = Int32Array.of(1, 2, 0, 2);
  const indices = Uint32Array.of(0, 1, 2, 3, 2, 1);
  const xyz = [2, 0, 0, 0, 2, 0, 0, -2, 0, -2, 0, 0];
  const measure = () => readHumanSideGap(indices, owners, 1, 2, (v, k) => xyz[3 * v + k]!);
  assert.deepEqual(measure(), { gap: -2, pairs: 0, first: undefined });
  xyz[9] = 1;
  assert.deepEqual(measure(), { gap: -2, pairs: 1, first: { left: 0, right: 3, coplanar: true } });
});
