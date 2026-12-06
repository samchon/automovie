import type { IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readCurveParentDirection } from "./readCurveParentDirection";

const frames = new Map<string, IAutoMovieCurveHierarchyFrame64>([
  ["root", { bone: "root", parent: null, rotation: [[0, -1, 0], [1, 0, 0], [0, 0, 1]], translationMm: [5, 5, 5] }],
]);

describe("readCurveParentDirection", () => {
  test("rotates without translating", () => {
    // A quarter turn about +z takes x to y and y to -x.
    assert.deepEqual(readCurveParentDirection(frames, "root", [1, 0, 0]), [0, 1, 0]);
    assert.deepEqual(readCurveParentDirection(frames, "root", [0, 2, 3]), [-2, 0, 3]);
  });

  test("refuses an unknown bone", () => {
    assert.throws(() => readCurveParentDirection(frames, "ghost", [1, 0, 0]), /Unknown bone/);
  });
});
