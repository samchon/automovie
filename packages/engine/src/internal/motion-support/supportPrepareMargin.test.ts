import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportPrepareMargin } from "./supportPrepareMargin";

function p(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

describe("supportPrepareMargin", () => {
  const square: IAutoMovieVector3[] = [p(0, 0), p(4, 0), p(4, 2), p(0, 2)];
  test("is the distance to the nearest edge inside, in either winding", () => {
    assert.equal(supportPrepareMargin(square)(p(1, 1)), 1);
    assert.equal(supportPrepareMargin(square)(p(3.5, 1)), 0.5);
    assert.equal(supportPrepareMargin([...square].reverse())(p(1, 0.25)), 0.25);
  });
  test("is minus the distance to the boundary outside", () => {
    assert.equal(supportPrepareMargin(square)(p(7, 6)), -5);
    assert.equal(supportPrepareMargin(square)(p(2, -3)), -3);
  });
  test("reads 0 on the boundary", () => {
    assert.equal(supportPrepareMargin(square)(p(2, 0)), 0);
  });
  test("measures a degenerate segment or point support from outside only", () => {
    // A point on the support is at margin +0: the margin is 0 - outside.
    assert.equal(supportPrepareMargin([p(0, 0), p(2, 0)])(p(1, 0)), 0);
    assert.equal(supportPrepareMargin([p(0, 0), p(2, 0)])(p(1, 3)), -3);
    assert.equal(supportPrepareMargin([p(1, 1)])(p(4, 5)), -5);
  });
  test("an empty support has no margin", () => {
    assert.equal(supportPrepareMargin([])(p(0, 0)), -Infinity);
  });
});
