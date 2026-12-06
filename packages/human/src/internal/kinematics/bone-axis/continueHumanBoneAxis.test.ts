import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { continueHumanBoneAxis } from "./continueHumanBoneAxis";

describe("continueHumanBoneAxis", () => {
  test("extends a bone past its endpoint by the given distance along its own direction", () => {
    assert.deepEqual(continueHumanBoneAxis([2, 3, 10], [5, -1, 10], 10), [11, -9, 10]);
  });

  test("returns the endpoint itself at zero distance and goes back toward the origin at a negative one", () => {
    assert.deepEqual(continueHumanBoneAxis([2, 3, 10], [5, -1, 10], 0), [5, -1, 10]);
    assert.deepEqual(continueHumanBoneAxis([2, 3, 10], [5, -1, 10], -5), [2, 3, 10]);
  });
});
