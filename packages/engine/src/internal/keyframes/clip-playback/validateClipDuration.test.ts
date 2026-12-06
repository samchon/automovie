import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { validateClipDuration } from "./validateClipDuration";

describe("validateClipDuration", () => {
  test("accepts a zero or positive duration and throws on a negative one", () => {
    validateClipDuration(0);
    validateClipDuration(2.5);
    assert.throws(() => validateClipDuration(-1), {
      message: "sampleClip clip duration must be non-negative, but was -1",
    });
  });
});
