import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMaterialWear } from "@automovie/interface";

import { wearWeight } from "./wearWeight";

test("wear skips unreachable noise and keeps the peak at subnormal coverage", () => {
  const layer: IAutoMovieMaterialWear.ILayer = {
    at: "facing",
    color: { r: 1, g: 1, b: 1, a: 1, hex: null },
    roughness: 1,
    width: 1,
    amount: Number.MIN_VALUE,
  };
  let reads: number = 0;
  const point = { get x(): number { ++reads; return 0; }, y: 0, z: 0 };
  assert.equal(wearWeight(layer, 0.5, 7, point), 0);
  assert.equal(reads, 0);
  assert.equal(wearWeight(layer, 1, 7, point), 0.5);
  assert.equal(reads, 1);
});
