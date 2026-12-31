import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { restrictBernsteinVector } from "./restrictBernsteinVector";
import { splitBernsteinVector } from "./splitBernsteinVector";

describe("restrictBernsteinVector", () => {
  test("restricts a line to its middle half", () => {
    // x = 4t on [1/4, 3/4] runs from 1 to 3.
    assert.deepEqual(
      restrictBernsteinVector([[0, 0, 0], [4, 0, 0]], 0.25, 0.75),
      [[1, 0, 0], [3, 0, 0]],
    );
  });

  test("restricts t^2 to [0, 1/2] as (t/2)^2", () => {
    assert.deepEqual(
      restrictBernsteinVector([[0, 0, 0], [0, 0, 0], [1, 0, 0]], 0, 0.5),
      [[0, 0, 0], [0, 0, 0], [0.25, 0, 0]],
    );
  });

  test("restricts t^2 to [1/2, 1] as ((1 + t)/2)^2", () => {
    assert.deepEqual(
      restrictBernsteinVector([[0, 0, 0], [0, 0, 0], [1, 0, 0]], 0.5, 1),
      [[0.25, 0, 0], [0.5, 0, 0], [1, 0, 0]],
    );
  });

  test("returns a copy over the whole chart", () => {
    assert.deepEqual(
      restrictBernsteinVector([[1, 2, 3], [4, 5, 6]], 0, 1),
      [[1, 2, 3], [4, 5, 6]],
    );
  });

  test("keeps the bits of two successive splits and leaves its controls alone", () => {
    const c: [number, number, number][] = [[0.1, -7, 1e8], [0.7, 1 / 3, 0.3], [-1.9, 2e-9, 5], [4.3, 11, -1e8]];
    const before: [number, number, number][] = structuredClone(c);
    for (const [a, b] of [[0.1, 0.7], [1 / 3, 1], [0, 0.4]] as const) {
      const [head] = splitBernsteinVector(c, b);
      const [, expected] = splitBernsteinVector(head, a / b);
      assert.deepEqual(restrictBernsteinVector(c, a, b), expected);
    }
    assert.deepEqual(c, before);
  });

  test("rejects an empty, reversed or out-of-chart interval", () => {
    const c: [number, number, number][] = [[0, 0, 0], [1, 0, 0]];
    for (const [a, b] of [[0.5, 0.5], [0.6, 0.4], [-0.1, 0.5], [0.5, 1.1]])
      assert.throws(
        () => restrictBernsteinVector(c, a!, b!),
        /A restriction must lie in its original chart/,
      );
  });
});
