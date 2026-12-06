import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarRegionFailure } from "./planarRegionFailure";
import { triangulateRegion } from "./triangulateRegion";

describe("planarRegionFailure", () => {
  test("distinguishes the first defective edge or insufficient ring", () => {
    for (const [outer, diagnostic] of [
      [[p(0, 0), p(1, 0)], "polygon outer ring needs at least three points"],
      [[p(0, 0), p(0, 0), p(1, 0), p(0, 1)], "polygon outer ring[0] repeats the point beside it"],
      [[p(0, 0), p(1, 0), p(2, 0)], "polygon outer ring encloses no area"],
      [[p(0, 0), p(3, 0), p(2, 0), p(2, 2)], "polygon outer ring[1] doubles back along its own edge"],
      [[p(0, 0), p(2, 2), p(2, 0), p(0, 3)], "polygon outer ring crosses itself between edge 0 and edge 2"],
    ] as const) assert.equal(planarRegionFailure({ outer }, "polygon"), diagnostic);
    assert.throws(() => triangulateRegion([p(0, 0), p(1, 0)], [], "section"), /section outer ring needs at least three points/);
  });

  test("accepts interior holes and refuses touching, outside and nested holes", () => {
    const outer = square(0, 4);
    assert.equal(planarRegionFailure({ outer, holes: [square(1, 2)] }, "polygon"), null);
    assert.equal(planarRegionFailure({ outer: square(1e8, 1e8 + 1) }, "polygon"), null);
    assert.equal(planarRegionFailure({ outer, holes: [[p(0, 1), p(1, 1), p(1, 2)]] }, "polygon"),
      "polygon outer ring and polygon hole[0] touch or cross at edge 3 and edge 0");
    assert.equal(planarRegionFailure({ outer, holes: [[p(5, 5), p(6, 5), p(6, 6)]] }, "polygon"),
      "polygon hole[0] must lie inside polygon outer ring");
    assert.equal(planarRegionFailure({ outer, holes: [square(1, 3), [p(1.5, 1.5), p(2, 1.5), p(2, 2)]] }, "polygon"),
      "polygon hole[1] must lie outside polygon hole[0]");
  });
});

function p(x: number, y: number): IAutoMovieProfilePoint {
  return { x, y };
}

function square(low: number, high: number): IAutoMovieProfilePoint[] {
  return [p(low, low), p(high, low), p(high, high), p(low, high)];
}
