import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { intersect } from "./intersect";

describe("intersect", () => {
  it("returns a single point side unchanged", () => {
    assert.deepEqual(intersect([{ x: 5, y: 5 }], [{ x: 0, y: 0 }, { x: 1, y: 0 }], 0), [{ x: 5, y: 5 }]);
  });

  it("overlaps two collinear segments within the band", () => {
    // B covers [0.5, 3] of A's [0, 2] along X, 0.01 off the line.
    assert.deepEqual(
      intersect(
        [{ x: 0, y: 0 }, { x: 2, y: 0 }],
        [{ x: 0.5, y: 0.01 }, { x: 3, y: 0.01 }],
        0.02,
      ),
      [{ x: 0.5, y: 0 }, { x: 2, y: 0 }],
    );
  });

  it("returns nothing for crossing or disjoint segments", () => {
    assert.deepEqual(intersect([{ x: 0, y: 0 }, { x: 2, y: 0 }], [{ x: 1, y: -1 }, { x: 1, y: 1 }], 0.01), []);
    assert.deepEqual(intersect([{ x: 0, y: 0 }, { x: 1, y: 0 }], [{ x: 2, y: 0 }, { x: 3, y: 0 }], 0.01), []);
  });
});
