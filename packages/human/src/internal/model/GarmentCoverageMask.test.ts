import assert from "node:assert/strict";
import { test } from "vitest";

import { GarmentCoverageMask } from "./GarmentCoverageMask";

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
