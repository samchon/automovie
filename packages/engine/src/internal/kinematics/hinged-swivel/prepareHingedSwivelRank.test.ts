import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHingedSwivelRank } from "./prepareHingedSwivelRank";

describe("prepareHingedSwivelRank", () => {
  test("buckets a deviation by floor(deviation / tie)", () => {
    const rank = prepareHingedSwivelRank(0.5);
    assert.deepEqual([0, 0.49, 0.5, 1.2, -0.1].map(rank), [0, 0, 1, 2, -1]);
  });
});
