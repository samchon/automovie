import assert from "node:assert/strict";
import { test } from "vitest";

import { GarmentCoverageMask } from "./GarmentCoverageMask";

test("both closed patches contain a centre on their cut and only one contains it on either side", () => {
  // At (1, 1, 1) the sign is the sum of the three weights. Conversion
  // to binary64 would lose the unit displacement of the last one.
  const scale = 1n << 80n;
  for (const step of [-1n, 0n, 1n]) {
    const mask = new GarmentCoverageMask();
    const taken = mask.take([[scale, scale, step - 2n * scale]]);
    assert.equal(taken.containsCentre(), step >= 0n);
    assert.equal(mask.containsCentre(), step <= 0n);
    assert.equal(mask.take([]).containsCentre(), step <= 0n);
    assert.equal(mask.containsCentre(), false);
  }
});

test("overlapping garment regions claim each area only once", (): void => {
  const mask: GarmentCoverageMask = new GarmentCoverageMask();
  assert.equal(mask.take([[-1n, -1n, -1n]]).fraction(), 0);
  assert.equal(mask.take([[1n, -1n, 1n]]).fraction(), 0.75);
  assert.equal(mask.take([[1n, -1n, 1n]]).fraction(), 0);
  assert.equal(mask.fraction(), 0.25);
  assert.equal(mask.take([[0n, 0n, 0n]]).fraction(), 0.25);
  assert.ok(mask.empty());
});

test("two projected panels leave the same narrow slit in either order", (): void => {
  const panels: [bigint, bigint, bigint][] = [[1n, -1n, 1n], [-5000001n, 4999999n, -5000001n]];
  for (const order of [panels, [...panels].reverse()]) {
    const mask: GarmentCoverageMask = new GarmentCoverageMask();
    for (const plane of order) mask.take([plane]);
    assert.ok(!mask.empty());
    assert.ok(Math.abs(mask.fraction() - 0.00000009999999) < Number.EPSILON);
  }
});

test("one exact half-space decision suffices even after clipping across a corner", (): void => {
  const mask: GarmentCoverageMask = new GarmentCoverageMask();
  const edge: [bigint, bigint, bigint] = [1n, -1n, 1n];
  const wedge = mask.take([edge]);
  edge.fill(0n);
  const before = wedge.clone();
  const half = wedge.take([[1n, -1n, -1n]]);
  assert.equal(half.fraction(), 0.25);
  assert.equal(wedge.fraction(), 0.5);
  const mirrored = wedge.take([[0n, 1n, -1n]]);
  assert.equal(mirrored.fraction() + wedge.fraction(), 0.5);
  assert.equal(before.fraction(), 0.75);
  let reads: number = 0;
  const all: [bigint, bigint, bigint] = new Proxy<[bigint, bigint, bigint]>([0n, 1n, 0n], {
    get(target, key, receiver) {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const claimed = before.take([all]);
  assert.ok(before.empty());
  assert.equal(claimed.fraction(), 0.75);
  assert.equal(reads, 3);
});
