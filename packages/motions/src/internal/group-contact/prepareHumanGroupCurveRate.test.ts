import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";


import { prepareHumanGroupCurveRate } from "./prepareHumanGroupCurveRate";

describe("prepareHumanGroupCurveRate", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [1, 3, 4],
    width: 3,
    degree: 3,
    coefficients: [
      1, 2, 1, 0, 4, -2, 0, 0, 0, 0, 0, 0,
      9, 6, 0, 0, 0, -2, 0, 0, 0, 1, 0, 0,
    ],
  };

  test("bounds the sum of absolute component rates within one cell", () => {
    const prepared = prepareHumanGroupCurveRate(curve);
    // On [1, 2], dx/dt rises from 2 to 4 and |dy/dt| stays at 2.
    const rate: number | undefined = prepared.rate({ start: 1, end: 2 });
    assert.ok(rate !== undefined && 6 <= rate && rate < 6 + 1e-12);
    assert.equal(prepared.rate({ start: 4, end: 5 }), 0);
  });
});
