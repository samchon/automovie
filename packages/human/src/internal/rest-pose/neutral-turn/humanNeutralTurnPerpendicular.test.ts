import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanNeutralTurnPerpendicular } from "./humanNeutralTurnPerpendicular";

describe("humanNeutralTurnPerpendicular", () => {
  test("removes the component along a unit normal without normalizing the remainder", () => {
    assert.deepEqual(humanNeutralTurnPerpendicular([3, -4, 12], [0, 0, 1]), [3, -4, 0]);
    assert.deepEqual(humanNeutralTurnPerpendicular([2, 2, 0], [1, 0, 0]), [0, 2, 0]);
  });
});
