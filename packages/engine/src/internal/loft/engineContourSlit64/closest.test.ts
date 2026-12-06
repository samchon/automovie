import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { closest } from "./closest";

describe("closest", () => {
  test("projects a point to the interior of a segment", () => {
    assert.deepEqual(closest([1, 1, 0], [0, 0, 0], [2, 0, 0]), {
      p: [1, 0, 0],
      t: 0.5,
      distance: 1,
    });
  });

  test("clamps a projection beyond either end to that endpoint", () => {
    assert.deepEqual(closest([5, 1, 0], [0, 0, 0], [2, 0, 0]), {
      p: [2, 0, 0],
      t: 1,
      distance: Math.hypot(3, 1),
    });
    assert.equal(closest([-1, 0, 0], [0, 0, 0], [2, 0, 0]).t, 0);
  });

  test("keeps a zero-length segment's endpoint", () => {
    assert.deepEqual(closest([0, 3, 4], [0, 0, 0], [0, 0, 0]), {
      p: [0, 0, 0],
      t: 0,
      distance: 5,
    });
  });
});
