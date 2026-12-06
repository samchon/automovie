import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";
import { planarCross } from "./planarCross";

const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y }) as IAutoMoviePlanarPoint;

describe("planarCross", () => {
  test("is twice the signed area of the turn origin, from, to", () => {
    assert.equal(planarCross(p(0, 0), p(2, 0), p(0, 3)), 6);
    assert.equal(planarCross(p(0, 0), p(0, 3), p(2, 0)), -6);
    assert.equal(planarCross(p(1, 1), p(3, 1), p(5, 1)), 0);
  });

  test("is invariant under a common translation", () => {
    assert.equal(planarCross(p(10, -4), p(12, -4), p(10, -1)), planarCross(p(0, 0), p(2, 0), p(0, 3)));
  });
});
