import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { appendBilinearPair } from "./appendBilinearPair";

describe("appendBilinearPair", () => {
  test("appends a new pair", () => {
    const points: number[] = [1, 2];
    assert.equal(appendBilinearPair(points, 3, 4), true);
    assert.deepEqual(points, [1, 2, 3, 4]);
  });

  test("skips a repeated pair and keeps the first zero signs", () => {
    const points: number[] = [-0, 5];
    assert.equal(appendBilinearPair(points, 0, 5), true);
    assert.equal(points.length, 2);
    assert.equal(Object.is(points[0], -0), true);
  });

  test("accepts a pair with a missed coordinate without appending", () => {
    const points: number[] = [];
    assert.equal(appendBilinearPair(points, null, 1), true);
    assert.equal(appendBilinearPair(points, 1, null), true);
    assert.deepEqual(points, []);
  });

  test("refuses a pair with an unrepresentable coordinate", () => {
    const points: number[] = [];
    assert.equal(appendBilinearPair(points, undefined, 1), false);
    assert.equal(appendBilinearPair(points, null, undefined), false);
    assert.deepEqual(points, []);
  });
});
