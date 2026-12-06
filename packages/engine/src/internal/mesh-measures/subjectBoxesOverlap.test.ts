import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSubjectBox } from "@automovie/interface";
import { subjectBoxesOverlap } from "./subjectBoxesOverlap";

function box(min: [number, number, number], max: [number, number, number]): IAutoMovieSubjectBox {
  return { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } } as IAutoMovieSubjectBox;
}

describe("subjectBoxesOverlap", () => {
  test("counts face, edge and corner contact as overlap because both interval ends are closed", () => {
    const unit: IAutoMovieSubjectBox = box([0, 0, 0], [1, 1, 1]);
    assert.equal(subjectBoxesOverlap(unit, box([1, 0, 0], [2, 1, 1])), true);
    assert.equal(subjectBoxesOverlap(unit, box([1, 1, 0], [2, 2, 1])), true);
    assert.equal(subjectBoxesOverlap(unit, box([1, 1, 1], [2, 2, 2])), true);
  });

  test("separates boxes apart on any one axis and is symmetric", () => {
    const unit: IAutoMovieSubjectBox = box([0, 0, 0], [1, 1, 1]);
    for (const other of [box([1.5, 0, 0], [2, 1, 1]), box([0, -2, 0], [1, -0.5, 1]), box([0, 0, 1 + 2 ** -52], [1, 1, 3])]) {
      assert.equal(subjectBoxesOverlap(unit, other), false);
      assert.equal(subjectBoxesOverlap(other, unit), false);
    }
    assert.equal(subjectBoxesOverlap(unit, box([0.25, 0.25, 0.25], [0.5, 0.5, 0.5])), true);
  });
});
