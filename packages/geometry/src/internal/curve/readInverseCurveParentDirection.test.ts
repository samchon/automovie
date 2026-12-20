import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { readInverseCurveParentDirection } from "./readInverseCurveParentDirection";

const frames = new Map<string, IAutoMovieCurveHierarchyFrame64>([
  ["root", { bone: "root", parent: null, rotation: [[0, -1, 0], [1, 0, 0], [0, 0, 1]], translationMm: [5, 5, 5] }],
]);

describe("readInverseCurveParentDirection", () => {
  test("applies the transposed rotation", () => {
    assert.deepEqual(readInverseCurveParentDirection(frames, "root", [0, 1, 0]), [1, 0, 0]);
    assert.deepEqual(readInverseCurveParentDirection(frames, "root", [-2, 0, 3]), [0, 2, 3]);
  });

  test("refuses an unknown bone", () => {
    assert.throws(() => readInverseCurveParentDirection(frames, "ghost", [1, 0, 0]), /Unknown bone/);
  });
});
