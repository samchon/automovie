import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { indexOf } from "./indexOf";

describe("indexOf", () => {
  test("indexes the upper arm, forearm and hand in chain order", () => {
    assert.deepStrictEqual((["upper", "lower", "hand"] as const).map(indexOf), [0, 1, 2]);
  });
});
