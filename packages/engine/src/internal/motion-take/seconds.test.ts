import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seconds } from "./seconds";

describe("seconds", () => {
  test("accepts nonnegative numbers including zero", () => {
    seconds(0, "t");
    seconds(12.5, "t");
  });
  test("refuses negative seconds and non-numbers", () => {
    for (const value of [-0.001, "1", null])
      assert.throws(() => seconds(value, "anchor.outputSeconds"), { message: "take-schema: anchor.outputSeconds expected nonnegative seconds" });
  });
});
