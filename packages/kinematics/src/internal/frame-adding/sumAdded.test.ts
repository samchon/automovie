import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { nearAll } from "../test/trial/nearAll";
import type { IAddedLayer } from "./IAddedLayer";
import { cubicBelowAdded } from "./cubicBelowAdded";
import { sumAdded } from "./sumAdded";

/** A body over 4 seconds, with an addition from 1 s to 3 s and another one over its whole time. */
const LAYER: Pick<IAddedLayer, "pieces" | "parts"> = {
  pieces: [{ body: 2, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, coordinates: [null, null], still: Float64Array.of(50, 60) }],
  parts: [
    { statement: 5, body: 2, coordinate: 0, curve: lineCurve("scalar", 1, 3, [2], [6]) },
    { statement: 6, body: 2, coordinate: 0, curve: lineCurve("scalar", 0, 4, [1], [5]) },
  ],
};

/** The value and the rate that are added to the first coordinate. */
const isAdded = (second: number, side: "left" | "right", expected: readonly [value: number, rate: number]): void => {
  const { values, rates } = sumAdded(LAYER, 2, second, side)!;
  assert.deepEqual([values[1], rates[1]], [0, 0]);
  nearAll([values[0]!, rates[0]!], expected, TRIAL_SETTING.tolerance.angle / 8, `${side} of ${second} s`);
};

describe("What is added to a body at a second", (): void => {
  test("later passes add and subtract the same value and rate on each side", () => {
    const curve = {
      ...lineCurve("scalar", 1, 1.5, [2], [3]),
      repeats: { count: 4, rise: Float64Array.of(1) },
    };
    const repeated = { ...LAYER, parts: [{ ...LAYER.parts[0]!, curve }, LAYER.parts[1]!] };
    for (const second of [1, 1.5, 2, 2.25, 2.5, 3, 3.5])
      for (const side of ["left", "right"] as const) {
        assert.deepEqual(sumAdded(repeated, 2, second, side), sumAdded(LAYER, 2, second, side));
        assert.deepEqual(cubicBelowAdded(LAYER.parts[0]!.curve, [curve], second, side), new Float64Array(4));
      }
  });

  test("all additions on a coordinate sum up, each within its own seconds", (): void => {
    isAdded(0.5, "right", [1.5, 1]);
    isAdded(2, "right", [7, 3]);
    isAdded(2, "left", [7, 3]);
    isAdded(3.5, "left", [4.5, 1]);
  });

  test("where one begins or ends, the side decides", (): void => {
    isAdded(1, "left", [2, 1]);
    isAdded(1, "right", [4, 3]);
    isAdded(3, "left", [10, 3]);
    isAdded(3, "right", [4, 1]);
  });

  test("at both ends of the body the side that exists counts for both", (): void => {
    for (const side of ["left", "right"] as const) {
      isAdded(0, side, [1, 1]);
      isAdded(4, side, [5, 1]);
    }
  });

  test("a body without an addition has none", (): void => {
    assert.equal(sumAdded(LAYER, 0, 2, "right"), null);
  });
});
