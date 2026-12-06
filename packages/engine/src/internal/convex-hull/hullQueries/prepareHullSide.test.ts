import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHullSide } from "./prepareHullSide";

describe("prepareHullSide", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });

  test("is positive left of the edge in x-z, as z is to x", () => {
    const side = prepareHullSide(p(0, 0), p(2, 0));
    assert.equal(side(p(1, 3)), 6);
    assert.equal(side(p(1, -1)), -2);
    assert.equal(side(p(5, 0, 9)), 0);
  });
});
