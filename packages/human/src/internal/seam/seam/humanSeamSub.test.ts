import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamSub } from "./humanSeamSub";

describe("humanSeamSub", () => {
  test("subtracts componentwise into a new array", () => {
    assert.deepEqual(humanSeamSub([5, 1, -2], [2, 3, -2]), [3, -2, 0]);
  });
});
