import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRingCrossingFailure } from "./planarRingCrossingFailure";

describe("planarRingCrossingFailure", () => {
  const p = (x: number, y: number): IAutoMovieVector2 => ({ x, y });

  it("names the first pair of edges of a bow tie that cross", () => {
    assert.equal(
      planarRingCrossingFailure([p(0, 0), p(2, 2), p(2, 0), p(0, 2)], "ring"),
      "ring crosses itself between edge 0 and edge 2",
    );
  });

  it("names the first of several crossings, whichever lies farthest to the left", () => {
    // Edges 0 and 2 cross at x = 9, edges 3 and 7 at x = 4.8.
    const ring = [p(8, 0), p(10, 2), p(10, 0), p(8, 2), p(0, 0), p(-2, 3), p(2, 2), p(0, 3)];
    assert.equal(planarRingCrossingFailure(ring.slice(0, 4), "ring"), "ring crosses itself between edge 0 and edge 2");
    assert.equal(planarRingCrossingFailure(ring, "ring"), "ring crosses itself between edge 0 and edge 2");
  });

  it("passes a convex and a concave simple ring, whose neighbouring edges only share corners", () => {
    assert.equal(planarRingCrossingFailure([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], "ring"), null);
    assert.equal(
      planarRingCrossingFailure([p(0, 0), p(4, 0), p(4, 4), p(2, 1), p(0, 4)], "ring"),
      null,
    );
  });
});
