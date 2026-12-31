import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { mean } from "./mean";

describe("vector3 mean", (): void => {
  test("averages MAX_VALUE points without overflowing the intermediate sum", (): void => {
    const got = mean([
      { x: Number.MAX_VALUE, y: Number.MIN_VALUE, z: -Number.MAX_VALUE },
      { x: Number.MAX_VALUE, y: Number.MIN_VALUE, z: -Number.MAX_VALUE },
    ]);
    assert.equal(got.x, Number.MAX_VALUE);
    assert.equal(got.y, Number.MIN_VALUE);
    assert.equal(got.z, -Number.MAX_VALUE);
  });
});
