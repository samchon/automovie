import type { IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readCurveParentFrame } from "./readCurveParentFrame";

describe("readCurveParentFrame", () => {
  test("returns a copy of the bone's frame", () => {
    const frame: IAutoMovieCurveHierarchyFrame64 = {
      bone: "root",
      parent: null,
      rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      translationMm: [1, 2, 3],
    };
    const copy = readCurveParentFrame(new Map([["root", frame]]), "root");
    assert.deepEqual(copy, frame);
    assert.notEqual(copy, frame);
    assert.notEqual(copy.translationMm, frame.translationMm);
  });

  test("refuses an unknown bone", () => {
    assert.throws(() => readCurveParentFrame(new Map(), "ghost"), /Unknown bone/);
  });
});
