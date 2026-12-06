import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { effectValue } from "./effectValue";

describe("effectValue", () => {
  test("is a deterministic unit value per seed, index and domain", () => {
    const values: number[] = [];
    for (let index: number = 0; index < 256; ++index) {
      const value: number = effectValue(7, index, 3);
      assert.ok(value >= 0 && value < 1);
      assert.equal(effectValue(7, index, 3), value);
      values.push(value);
    }
    // 256 draws from a 32-bit mixer do not repeat and spread over the interval.
    assert.equal(new Set(values).size, 256);
    const mean: number = values.reduce((sum, value) => sum + value, 0) / values.length;
    assert.ok(Math.abs(mean - 0.5) < 0.1, `${mean}`);
  });

  test("changes with each of its inputs", () => {
    const base: number = effectValue(1, 2, 3);
    assert.notEqual(effectValue(2, 2, 3), base);
    assert.notEqual(effectValue(1, 3, 3), base);
    assert.notEqual(effectValue(1, 2, 4), base);
  });
});
