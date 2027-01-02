import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineTurns } from "./lineTurns";

/** A curve of one component triple for each piece, each written as its four powers. */
const curveOf = (times: readonly number[], coefficients: readonly number[]): IAutoMovieStagedCurve =>
  ({ times: Float64Array.from(times), coefficients: Float64Array.from(coefficients), width: 3 }) as unknown as IAutoMovieStagedCurve;

describe("lineTurns", () => {
  test("tells where a piece that keeps one line turns back", () => {
    // Along (3, 4) the way is s - s^2, whose speed 1 - 2s turns at a half.
    const curve = curveOf([0, 1], [
      0, 3, -3, 0,
      0, 4, -4, 0,
      0, 0, 0, 0,
    ]);
    assert.deepEqual(lineTurns(curve), [[0.5]]);
  });

  test("keeps a near reversal off the line while an exact reversal turns at a half", () => {
    const exact = curveOf([0, 1], [
      0, 1, -1, 0,
      0, 1, -1, 0,
      0, 0, 0, 0,
    ]);
    assert.deepEqual(lineTurns(exact), [[0.5]]);
    const near = curveOf([0, 1], [
      0, 1, -1, 0,
      0, 1, -1 + 2 ** -50, 0,
      0, 0, 0, 0,
    ]);
    assert.equal(lineTurns(near)[0], undefined);
  });

  test("leaves out a turn that lies outside its piece", () => {
    // The speed 1 - 2s would turn at a half, behind a piece of 0.25.
    const curve = curveOf([0, 0.25], [
      0, 1, -1, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ]);
    assert.deepEqual(lineTurns(curve), [[]]);
  });

  test("has no entry for a piece whose slopes leave the line", () => {
    const curve = curveOf([0, 1, 2], [
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 0,

      1, 1, 0, 0,
      1, 0, 0, 0,
      0, 0, 0, 0,
    ]);
    const turns = lineTurns(curve);
    assert.equal(turns[0], undefined);
    assert.deepEqual(turns[1], []);
  });
});
