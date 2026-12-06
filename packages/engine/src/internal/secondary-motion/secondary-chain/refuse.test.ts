import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("reports the reason as a failure", () => {
    assert.deepEqual(refuse("joint 0 needs a positive length"), { success: false, reason: "joint 0 needs a positive length" });
  });
});
