import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { clamp } from "./clamp";

describe("clamp", () => {
  test("holds a value inside its bounds and propagates NaN", () => {
    assert.deepEqual([5, -5, 0.5].map((value: number): number => clamp(value, -1, 2)), [2, -1, 0.5]);
    assert.ok(Number.isNaN(clamp(NaN, 0, 1)));
  });
});
