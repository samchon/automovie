import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAddedLayer } from "./IAddedLayer";
import { lineCurve } from "./lineCurve";
import { sumAdded } from "./sumAdded";

/** A body over 4 seconds, with an addition from 1 s to 3 s and another one over its whole time. */
const LAYER: Pick<IAddedLayer, "pieces" | "parts"> = {
  pieces: [{ body: 2, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, coordinates: [null, null], still: Float64Array.of(50, 60) }],
  parts: [
    { statement: 5, body: 2, coordinate: 0, curve: lineCurve("scalar", 1, 3, [2], [6]) },
    { statement: 6, body: 2, coordinate: 0, curve: lineCurve("scalar", 0, 4, [1], [5]) },
  ],
};

const read = (second: number, side: "left" | "right"): readonly number[] => {
  const { values, rates } = sumAdded(LAYER, 2, second, side)!;
  assert.deepEqual([values[1], rates[1]], [0, 0]);
  return [values[0]!, rates[0]!];
};

describe("What is added to a body at a second", (): void => {
  test("all additions on a coordinate sum up, each within its own seconds", (): void => {
    assert.deepEqual(read(0.5, "right"), [1.5, 1]);
    assert.deepEqual(read(2, "right"), [7, 3]);
    assert.deepEqual(read(2, "left"), [7, 3]);
    assert.deepEqual(read(3.5, "left"), [4.5, 1]);
  });

  test("where one begins or ends, the side decides", (): void => {
    assert.deepEqual([read(1, "left"), read(1, "right")], [[2, 1], [4, 3]]);
    assert.deepEqual([read(3, "left"), read(3, "right")], [[10, 3], [4, 1]]);
  });

  test("at both ends of the body the side that exists counts for both", (): void => {
    assert.deepEqual([read(0, "left"), read(0, "right")], [[1, 1], [1, 1]]);
    assert.deepEqual([read(4, "left"), read(4, "right")], [[5, 1], [5, 1]]);
  });

  test("a body without an addition has none", (): void => {
    assert.equal(sumAdded(LAYER, 0, 2, "right"), null);
  });
});
