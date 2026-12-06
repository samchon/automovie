import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seed } from "./seed";

describe("seed", () => {
  test("returns the owner id of an exact seed string, whitespace kept", () => {
    assert.equal(seed({ id: "crowd", value: " 42 " }, "s"), "crowd");
  });
  test("refuses a non-string value before reading the id", () => {
    assert.throws(() => seed({ id: " bad", value: 42 }, "s"), { message: "take-schema: s.value expected a string" });
  });
});
