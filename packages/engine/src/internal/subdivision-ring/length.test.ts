import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { length } from "./length";

describe("length", () => {
  test("is the Euclidean length without intermediate overflow", () => {
    assert.equal(length([3, 4, 12]), 13);
    const half: number = Number.MAX_VALUE / 2;
    assert.ok(Math.abs(length([half, half, 0]) / (half * Math.SQRT2) - 1) <= 2 ** -51);
  });
});
