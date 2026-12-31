import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { followMeasure } from "./followMeasure";

test("a steep first row keeps its change and both rates even near the start", () => {
  for (const width of [0.5e-9, 0.125]) {
    const curve = followMeasure(lineCurve("scalar", 0, 1, [0], [1]), [
      { at: 0, factor: 0 }, { at: width, factor: 1 },
    ], 0, 1);
    assert.deepEqual([...curve.times], [0, width, 1]);
    const value = new Float64Array(1);
    const rate = new Float64Array(1);
    for (const [at, side, factor, slope] of [
      [0, "right", 0, 1 / width], [width / 2, "right", 0.5, 1 / width],
      [width, "left", 1, 1 / width], [width, "right", 1, 0], [1, "left", 1, 0],
    ] as const) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, at, side, value, rate);
      assert.ok(Math.abs(value[0]! - factor) <= Number.EPSILON);
      assert.equal(rate[0], slope);
    }
  }
});
