import type { IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { transformCurveParentPoint } from "./transformCurveParentPoint";

const frame: IAutoMovieCurveHierarchyFrame64 = {
  bone: "root",
  parent: null,
  rotation: [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  translationMm: [1, 2, 3],
};
const frames = new Map([["root", frame]]);
// Column-major world matrix of the quarter turn and translation above.
const matrices = new Map([["root", [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1]]]);

describe("transformCurveParentPoint", () => {
  test("rotates then translates", () => {
    assert.deepEqual(transformCurveParentPoint(frames, matrices, "root", [1, 0, 0]), [1, 3, 3]);
  });

  test("refuses an unknown bone", () => {
    assert.throws(() => transformCurveParentPoint(frames, matrices, "ghost", [0, 0, 0]), /Unknown bone/);
  });

  test("refuses an overflowing transform", () => {
    const big = Number.MAX_VALUE;
    const far = new Map([["root", [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, big, 0, 0, 1]]]);
    assert.throws(
      () => transformCurveParentPoint(frames, far, "root", [big, 0, 0]),
      /Transformed curve point must remain finite/,
    );
  });
});
