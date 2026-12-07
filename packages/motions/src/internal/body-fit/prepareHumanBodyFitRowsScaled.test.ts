import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";
import { prepareHumanBodyFitRowsScaled } from "./prepareHumanBodyFitRowsScaled";

describe("prepareHumanBodyFitRowsScaled", () => {
  test("scales each variable's rate by its unit into millimetres", () => {
    const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [
      { linear: { x: 0, y: 2, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: null },
      { linear: { x: 0, y: -0.5, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: null },
    ];
    const rows = prepareHumanBodyFitRowsScaled({ units: [0.01, 4] })(motions, (m) => m.linear.y);
    // 2 m per unit of 0.01 is 20 mm; -0.5 m per unit of 4 is -2000 mm.
    assert.deepEqual(rows, [20, -2000]);
  });
});
