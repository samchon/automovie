import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { cellHumanGroupAxis } from "./cellHumanGroupAxis";

/** A linear (degree 1) rotation-vector curve; coefficients run cell, axis, power. */
const curve = (coefficients: number[]): IAutoMovieMotionHumanPreparedCurve => ({
  times: [0, 1, 2],
  width: 3,
  degree: 1,
  coefficients,
});
const IDENTITY: number[] = [0, 0, 0, 1, 0, 0, 0, 1];

describe("cellHumanGroupAxis", () => {
  test("reads a cell with no origin turn and no polynomial as neutral", () => {
    assert.equal(cellHumanGroupAxis(curve(new Array(12).fill(0)), IDENTITY, 0), "neutral");
  });

  test("names the one axis carried by the cell's polynomial or its origin", () => {
    //            cell 0: x x  y y  z z | cell 1: x x  y y  z z
    const c = curve([0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0]);
    assert.equal(cellHumanGroupAxis(c, IDENTITY, 0), 1);
    assert.equal(cellHumanGroupAxis(c, IDENTITY, 1), "neutral");
    const z = curve([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0]);
    assert.equal(cellHumanGroupAxis(z, IDENTITY, 1), 2);
    assert.equal(cellHumanGroupAxis(curve(new Array(12).fill(0)), [0.6, 0, 0, 0.8, 0, 0, 0, 1], 0), 0);
  });

  test("reads two carried axes in one cell as mixed", () => {
    assert.equal(cellHumanGroupAxis(curve([0.2, 0, 0, 0.3, 0, 0, 0, 0, 0, 0, 0, 0]), IDENTITY, 0), "mixed");
    // An origin turn about x with a polynomial about z.
    assert.equal(cellHumanGroupAxis(curve([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]), [0.6, 0, 0, 0.8, 0, 0, 0, 1], 0), "mixed");
  });
});
