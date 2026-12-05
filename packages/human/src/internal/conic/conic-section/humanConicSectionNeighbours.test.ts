import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionNeighbours } from "./humanConicSectionNeighbours";

describe("humanConicSectionNeighbours", () => {
  test("finds the nearest resolved anchors before and after an anchor round the ring", () => {
    assert.deepEqual(humanConicSectionNeighbours(2, [[0, 0], null, null, null, [1, 1], null]), [0, 4]);
    assert.deepEqual(humanConicSectionNeighbours(0, [null, null, [2, 2], null]), [2, 2]);
  });

  test("refuses a ring with no resolved anchor", () => {
    assert.throws(() => humanConicSectionNeighbours(0, [null, null, null]), /neighbours: no anchor of the ring of 3 qualifies/);
  });
});
