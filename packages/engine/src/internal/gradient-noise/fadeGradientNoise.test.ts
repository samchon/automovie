import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fadeGradientNoise } from "./fadeGradientNoise";

describe("fadeGradientNoise", () => {
  test("rises from 0 to 1 through one half at the middle", () => {
    assert.deepEqual([fadeGradientNoise(0), fadeGradientNoise(0.5), fadeGradientNoise(1)], [0, 0.5, 1]);
  });

  test("equals 6t^5 - 15t^4 + 10t^3 and is symmetric about the middle", () => {
    for (const t of [0.1, 0.25, 0.4]) {
      assert.ok(Math.abs(fadeGradientNoise(t) - (6 * t ** 5 - 15 * t ** 4 + 10 * t ** 3)) < 1e-15);
      assert.ok(Math.abs(fadeGradientNoise(1 - t) - (1 - fadeGradientNoise(t))) < 1e-15);
      assert.ok(fadeGradientNoise(t) <= t);
    }
  });

  test("leaves both ends with zero slope", () => {
    // Central differences of the quintic vanish to second order at 0 and 1.
    const h: number = 1e-4;
    assert.ok(fadeGradientNoise(h) / h < 1e-7);
    assert.ok((1 - fadeGradientNoise(1 - h)) / h < 1e-7);
  });
});
