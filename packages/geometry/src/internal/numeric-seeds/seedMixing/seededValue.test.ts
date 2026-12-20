import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { seededValue } from "./seededValue";

describe("seededValue", () => {
  test("tells a trailing zero part from its absence", () => {
    assert.notEqual(seededValue(1, 2, 0), seededValue(1, 2));
  });

  test("averages a thousand consecutive seeds near one half", () => {
    let sum: number = 0;
    for (let seed: number = 0; seed < 1000; seed++) sum += seededValue(seed);
    assert.ok(Math.abs(sum / 1000 - 0.5) <= 0.05, `${sum / 1000}`);
  });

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
