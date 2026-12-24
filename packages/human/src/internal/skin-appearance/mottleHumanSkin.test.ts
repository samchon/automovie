import assert from "node:assert/strict";
import { test } from "vitest";

import { mottleHumanSkin } from "./mottleHumanSkin";

test("the unevenness has no bias, stays within one half and follows its seed", (): void => {
  let sum: number = 0;
  let count: number = 0;
  let same: number = 0;
  for (let x: number = 0; x < 20; ++x)
    for (let y: number = 0; y < 20; ++y)
      for (let z: number = 0; z < 20; ++z) {
        const at: [number, number, number] = [0.031 * x, 0.029 * y, 0.037 * z - 0.3];
        const value: number = mottleHumanSkin(...at, 5);
        assert.ok(Math.abs(value) <= 0.5);
        if (value === mottleHumanSkin(...at, 6)) ++same;
        sum += value;
        ++count;
      }
  assert.ok(Math.abs(sum / count) < 0.02, String(sum / count));
  assert.equal(same, 0);
});

test("the unevenness has no step across the layers of its fields", (): void => {
  for (const at of [-0.043, 0, 0.017, 0.0071, 0.086]) {
    const [before, after]: number[] = [at - 1e-7, at + 1e-7].map((z: number): number => mottleHumanSkin(0.05, 1.2, z, 3));
    assert.ok(Math.abs(before! - after!) < 1e-4, String(at));
  }
});
