import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionMeet } from "./humanConicSectionMeet";

describe("humanConicSectionMeet", () => {
  test("meets two tangent lines at their intersection", () => {
    assert.deepEqual(humanConicSectionMeet([0, 0], [1, 0], [5, 3], [0, 1]), [5, 0]);
    // x + y = 2 meets y = x at (1, 1).
    assert.deepEqual(humanConicSectionMeet([2, 0], [-1, 1], [3, 3], [1, 1]), [1, 1]);
  });

  test("reads parallel tangents as the chord's midpoint", () => {
    assert.deepEqual(humanConicSectionMeet([0, 0], [1, 0], [4, 2], [-2, 0]), [2, 1]);
  });
});
