import type { IAutoMovieHeightSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareAnchoredHeight } from "./prepareAnchoredHeight";

describe("prepareAnchoredHeight", () => {
  test("uses a level datum when an anchor or a usable ramp is absent", () => {
    const anchor = { x: 0, y: 5, z: 0 };
    const cases: readonly (readonly [IAutoMovieHeightSurface, number])[] = [
      [{}, 0],
      [{ anchor }, 5],
      [{ anchor, rampTo: null }, 5],
      [{ anchor, rampTo: { x: 0, y: 99, z: 0 } }, 5],
      // The squared XZ span is 1e-10 m², below the ramp cutoff.
      [{ anchor, rampTo: { x: 1e-5, y: 99, z: 0 } }, 5],
    ];
    for (const [surface, expected] of cases)
      assert.equal(prepareAnchoredHeight(surface)(-2, 3), expected);
  });

  test("extrapolates the diagonal ramp and ignores perpendicular travel", () => {
    const height = prepareAnchoredHeight({
      anchor: { x: 2, y: 5, z: 3 },
      rampTo: { x: 6, y: 13, z: 7 },
    });
    // The ramp rises one metre per metre of X or Z travel, so y = x + z.
    const queries: readonly (readonly [number, number, number])[] = [
      [4, 5, 9],
      [10, 11, 21],
      [2, 3, 5],
      [7, 2, 9],
      [-2, -1, -3],
      [6, 7, 13],
      [4, 5, 9],
    ];
    for (const [x, z, expected] of queries)
      assert.equal(height(x, z), expected);
  });
});
