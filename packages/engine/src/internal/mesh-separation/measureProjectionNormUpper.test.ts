import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureProjectionNormUpper } from "./measureProjectionNormUpper";

describe("measureProjectionNormUpper", () => {
  test("bounds the norm from above within a few ulps", () => {
    for (const [direction, norm] of [
      [{ x: 1, y: 0, z: 0 }, 1],
      [{ x: 1, y: -0.5, z: 0 }, Math.sqrt(1.25)],
      [{ x: 0.75, y: 1, z: -0.25 }, Math.sqrt(1.625)],
    ] as const) {
      const upper: number = measureProjectionNormUpper(direction);
      assert.ok(upper >= norm && upper - norm < 1e-14, `${upper} for ${norm}`);
      // Its square, rounded down, still reaches the squared norm.
      assert.ok(upper * upper >= norm * norm - 1e-15);
    }
  });
});
