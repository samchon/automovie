import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { planarRingFailure } from "./planarRingFailure";

describe("planarRingFailure", () => {
  const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y });

  it("reports defects in its declared order", () => {
    for (const [ring, diagnostic] of [
      [[p(0, 0), p(1, 0)], "r needs at least three points"],
      [[p(0, 0), p(1, 0), p(1, 0), p(0, 1)], "r[1] repeats the point beside it"],
      // The closing edge repeats too: the last corner equals the first.
      [[p(0, 0), p(1, 0), p(0, 1), p(0, 0)], "r[3] repeats the point beside it"],
      // A collinear ring has no area before its doubling back is classified.
      [[p(0, 0), p(2, 0), p(1, 0)], "r encloses no area"],
      [[p(0, 0), p(3, 0), p(2, 0), p(2, 2)], "r[1] doubles back along its own edge"],
      [[p(0, 0), p(2, 2), p(2, 0), p(0, 3)], "r crosses itself between edge 0 and edge 2"],
    ] as const)
      assert.equal(planarRingFailure(ring, "r"), diagnostic);
  });

  it("accepts a simple ring of either winding and a straight corner", () => {
    assert.equal(planarRingFailure([p(0, 0), p(1, 0), p(0, 1)], "r"), null);
    assert.equal(planarRingFailure([p(0, 1), p(1, 0), p(0, 0)], "r"), null);
    assert.equal(planarRingFailure([p(1, 0), p(2, 0), p(2, 2), p(0, 2), p(0, 0)], "r"), null);
  });
});
