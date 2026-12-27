import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { correctCurve } from "./correctCurve";

test("a correction in the middle of three cubics leaves every bit of the outer two", (): void => {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, 3),
    coefficients: Float64Array.of(1, 0.1, -0.2, 0.1, 1, 1, -1, 0, 1, -1, 0.3, 0.7),
  };
  const changed = correctCurve(curve, {
    kind: "scalar", width: 1, times: Float64Array.of(1, 2), coefficients: Float64Array.of(0, 2, -2, 0),
  }, { start: 1, end: 2 });
  assert.deepEqual(changed.times, curve.times);
  assert.deepEqual(changed.coefficients.slice(0, 4), curve.coefficients.slice(0, 4));
  assert.deepEqual(changed.coefficients.slice(4, 8), Float64Array.of(1, 3, -3, 0));
  assert.deepEqual(changed.coefficients.slice(8), curve.coefficients.slice(8));
});
