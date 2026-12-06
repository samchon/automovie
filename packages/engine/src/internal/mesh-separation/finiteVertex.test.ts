import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { finiteVertex } from "./finiteVertex";

describe("finiteVertex", () => {
  test("accepts finite coordinates up to the largest binary64 magnitude", () => {
    assert.equal(finiteVertex({ x: 1, y: -2, z: Number.MAX_VALUE }), true);
  });

  test("detects a coordinate that overflowed in either direction", () => {
    // 1e39 overflows when rounded to Float32.
    assert.equal(finiteVertex({ x: 0, y: Math.fround(1e39), z: 0 }), false);
    assert.equal(finiteVertex({ x: 0, y: 0, z: -Infinity }), false);
  });
});
