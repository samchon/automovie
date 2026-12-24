import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sumTolerance } from "./sumTolerance";

const sum = (
  factors: readonly number[],
  more: Partial<IAutoMovieResolvedRig.ISum> = {},
): IAutoMovieResolvedRig.ISum => ({
  type: "sum",
  coordinates: Int32Array.from(factors.keys()),
  factors: Float64Array.from(factors),
  least: 0,
  most: 0,
  ...more,
});
const each = (coordinate: number): number => [0.5, 0.1][coordinate]!;
const steep = { rows: Float64Array.of(0, 0, 1, 2, 2, 12), repeats: false };

describe("The miss of a sum that counts as none", () => {
  test("it is the least that one coordinate alone may make, and a term without a share makes none", () => {
    assert.equal(sumTolerance(sum([1, -2]), each), 0.2);
    assert.equal(sumTolerance(sum([1, 0]), each), 0.5);
    assert.equal(sumTolerance(sum([]), each), 0);
  });

  test("a term that counts by its own value decides over one that a table reads", () => {
    assert.equal(sumTolerance(sum([1, -0.001], { tables: [null, steep] }), each), 0.5);
    assert.equal(sumTolerance(sum([1, 1], { tables: [steep, steep] }), each), 1);
  });
});
