import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { radialDistance } from "./radialDistance";

describe("radialDistance", () => {
  // The square of half-width 2 about the origin.
  const square: [number, number][] = [[2, -2], [2, 2], [-2, 2], [-2, -2]];

  test("reads where a ray leaves a convex ring, in units of the ray", () => {
    assert.equal(radialDistance(square, [1, 0]), 2);
    assert.equal(radialDistance(square, [0, -0.5]), 4);
    assert.equal(radialDistance(square, [1, 1]), 2);
  });

  test("reads the furthest crossing of a non-convex ring", () => {
    // A slot from the top over x in [1, 2] down to y = -1: the ray along +x leaves at 1, re-enters at 2 and leaves at 4.
    const slotted: [number, number][] = [[-2, -2], [4, -2], [4, 2], [2, 2], [2, -1], [1, -1], [1, 2], [-2, 2]];
    assert.equal(radialDistance(slotted, [1, 0]), 4);
  });

  test("reads zero for a ray that meets no edge", () => {
    assert.equal(radialDistance([[1, 1], [2, 1], [2, 2]], [-1, 0]), 0);
  });
});
