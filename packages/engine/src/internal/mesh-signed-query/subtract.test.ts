import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subtract } from "./subtract";

describe("subtract", () => {
  test("subtracts componentwise", () => {
    assert.deepEqual(subtract([3, 2, 1], [1, 2, 3]), [2, 0, -2]);
  });
});
