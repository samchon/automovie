import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { validNodeIndex } from "./validNodeIndex";

describe("validNodeIndex", (): void => {
  test("admits each whole index inside the inventory", (): void => {
    assert.equal(validNodeIndex(0, 3), true);
    assert.equal(validNodeIndex(2, 3), true);
  });

  test("rejects indices past either end, fractions, non-numbers and any index into an empty inventory", (): void => {
    for (const value of [-1, 3, 0.5, Number.NaN, "2", undefined, null])
      assert.equal(validNodeIndex(value, 3), false);
    assert.equal(validNodeIndex(0, 0), false);
  });
});
