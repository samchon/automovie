import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePointHullDistance } from "./preparePointHullDistance";

describe("preparePointHullDistance", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const distance = preparePointHullDistance([p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);

  test("is zero inside and the boundary distance outside", () => {
    assert.equal(distance(p(1, 1)), 0);
    assert.equal(distance(p(5, 1)), 3);
    // Beyond a corner: the 3-4-5 triangle.
    assert.equal(distance(p(5, 6)), 5);
  });

  test("measures to the vertex or segment of a small hull, Infinity for none", () => {
    assert.equal(preparePointHullDistance([p(1, 1)])(p(4, 5)), 5);
    assert.equal(preparePointHullDistance([p(0, 0), p(2, 0)])(p(1, 3)), 3);
    assert.equal(preparePointHullDistance([])(p(0, 0)), Infinity);
  });
});
