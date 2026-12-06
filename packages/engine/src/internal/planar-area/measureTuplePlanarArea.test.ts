import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureTuplePlanarArea } from "./measureTuplePlanarArea";

describe("measureTuplePlanarArea", () => {
  test("measures a ring of XY tuples", () => {
    assert.equal(
      measureTuplePlanarArea([
        [0, 0],
        [4, 0],
        [0, 3],
      ]),
      6,
    );
  });

  test("measures a concave ring by its enclosed area", () => {
    // A 2 x 2 square with its upper-right 1 x 1 quarter cut away.
    assert.equal(
      measureTuplePlanarArea([
        [0, 0],
        [2, 0],
        [2, 1],
        [1, 1],
        [1, 2],
        [0, 2],
      ]),
      3,
    );
  });

  test("is 0 for a degenerate ring", () => {
    assert.equal(
      measureTuplePlanarArea([
        [0, 0],
        [1, 1],
        [2, 2],
      ]),
      0,
    );
  });
});
