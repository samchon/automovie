import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePointInHull } from "./preparePointInHull";

describe("preparePointInHull", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const inside = preparePointInHull([p(0, 0), p(1, 0), p(1, 1), p(0, 1)]);

  test("admits interior and boundary points of a counter-clockwise hull", () => {
    assert.equal(inside(p(0.5, 0.5)), true);
    assert.equal(inside(p(1, 0.5)), true);
    assert.equal(inside(p(0, 0)), true);
  });

  test("refuses points outside beyond the 1e-9 side slack", () => {
    assert.equal(inside(p(1.5, 0.5)), false);
    assert.equal(inside(p(0.5, -1e-8)), false);
    assert.equal(inside(p(0.5, -1e-10)), true);
  });

  test("admits nothing for a hull of fewer than three vertices", () => {
    assert.equal(preparePointInHull([p(0, 0), p(1, 0)])(p(0.5, 0)), false);
  });
});
