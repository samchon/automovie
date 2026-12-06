import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { seededValue } from "./seededValue";

describe("seededValue", () => {
  test("draws in [0, 1) and repeats for the same parts", () => {
    const value: number = seededValue(4, 2, 9);
    assert.ok(value >= 0 && value < 1);
    assert.equal(seededValue(4, 2, 9), value);
  });

  test("depends on the order of its parts", () => {
    assert.notEqual(seededValue(1, 2), seededValue(2, 1));
    assert.notEqual(seededValue(1), seededValue(1, 0));
  });

  test("spreads consecutive identities evenly over ten bins", () => {
    // A uniform draw puts 1,000 of 10,000 values in each bin; the chi-square
    // statistic with 9 degrees of freedom stays below 27.9 at p = 0.001.
    const bins: number[] = new Array<number>(10).fill(0);
    for (let id: number = 0; id < 10_000; id++) bins[Math.floor(seededValue(id, 77) * 10)]!++;
    const chi: number = bins.reduce((sum: number, n: number): number => sum + (n - 1000) ** 2 / 1000, 0);
    assert.ok(chi < 27.9, `${chi}`);
  });
});
