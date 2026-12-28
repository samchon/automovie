import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { transformCurveParentPoint } from "./transformCurveParentPoint";

// Column-major world matrix of a quarter turn about Z and translation [1, 2, 3].
const matrices = new Map([["root", [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1]]]);

describe("transformCurveParentPoint", () => {
  test("rotates then translates", () => {
    assert.deepEqual(transformCurveParentPoint(matrices, "root", [1, 0, 0]), [1, 3, 3]);
  });

  test("refuses an unknown bone", () => {
    assert.throws(() => transformCurveParentPoint(matrices, "ghost", [0, 0, 0]), /Unknown bone/);
  });

  test("refuses an overflowing transform", () => {
    const big = Number.MAX_VALUE;
    const far = new Map([["root", [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, big, 0, 0, 1]]]);
    assert.throws(
      () => transformCurveParentPoint(far, "root", [big, 0, 0]),
      /Transformed curve point must remain finite/,
    );
  });
});
