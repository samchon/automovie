import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILevelRegion } from "./ILevelRegion";
import { clampMassPlace } from "./clampMassPlace";

test.each([8, 16])("only a miss needs corners across %i pressure samples", (count) => {
  let reads = 0;
  const near = 1 / 1024;
  const whole: ILevelRegion = {
    sides: [
      { x: 1, z: 0, most: 1 }, { x: -1, z: 0, most: 1 },
      { x: 0, z: 1, most: 1 }, { x: 0, z: -1, most: 1 },
    ],
    get corners() {
      ++reads;
      return [{ x: 1, z: 1 }, { x: -1, z: 1 }, { x: -1, z: -1 }, { x: 1, z: -1 }];
    },
  };
  const regions = [{ whole, habit: null }];
  for (const rule of ["wished", "kept"] as const) {
    for (let i = 0; i < count; ++i) {
      const at = { x: i / count, z: 1 + near };
      assert.deepEqual(clampMassPlace(at, regions, rule, near), at);
    }
  }
  assert.equal(reads, 0);
  const outside = clampMassPlace({ x: 2, z: 2 }, regions, "wished", near);
  assert.ok(Math.abs(outside.x - 1) <= near && Math.abs(outside.z - 1) <= near);
  assert.equal(reads, 1);
  const inner = clampMassPlace({ x: 0.75, z: 0 }, regions, "inner", near);
  assert.deepEqual(inner, { x: 0.5, z: 0 });
});
