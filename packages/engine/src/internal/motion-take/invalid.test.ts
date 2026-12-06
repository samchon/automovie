import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { invalid } from "./invalid";

describe("invalid", () => {
  test("throws the field's address and expectation", () => {
    assert.throws(() => invalid("take.files[0]", "expected an object"), { message: "take-schema: take.files[0] expected an object" });
  });
});
