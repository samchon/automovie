import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { shortestDegrees } from "./shortestDegrees";

describe("shortestDegrees", () => {
  test("wraps into (-180, 180] and reads a half turn either way as +180", () => {
    assert.deepEqual([190, -190, 540, 180, -180].map(shortestDegrees), [-170, 170, 180, 180, 180]);
  });
});
