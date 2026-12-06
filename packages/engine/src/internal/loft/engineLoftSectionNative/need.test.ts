import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { need } from "./need";

describe("need", () => {
  test("unwraps a successful result", () => {
    assert.equal(need({ success: true, value: 7 }), 7);
  });

  test("throws a failed result's reason as a split-quarter chain refusal", () => {
    assert.throws(
      () => need({ success: false, reason: "no guide" }),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message === "Native split-quarter chain: no guide",
    );
  });
});
