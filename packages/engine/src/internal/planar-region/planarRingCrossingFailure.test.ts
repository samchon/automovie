import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { planarRingCrossingFailure } from "./planarRingCrossingFailure";

describe("planarRingCrossingFailure", () => {
  const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y });

  it("names the first pair of edges of a bow tie that cross", () => {
    assert.equal(
      planarRingCrossingFailure([p(0, 0), p(2, 2), p(2, 0), p(0, 2)], "ring"),
      "ring crosses itself between edge 0 and edge 2",
    );
  });

  it("passes a convex and a concave simple ring, whose neighbouring edges only share corners", () => {
    assert.equal(planarRingCrossingFailure([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], "ring"), null);
    assert.equal(
      planarRingCrossingFailure([p(0, 0), p(4, 0), p(4, 4), p(2, 1), p(0, 4)], "ring"),
      null,
    );
  });
});
