import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { errorText } from "./errorText";

describe("errorText", (): void => {
  test("names an Error by its name and message", (): void => {
    assert.equal(errorText(new RangeError("too far")), "RangeError: too far");
  });

  test("prints any other thrown value as text", (): void => {
    assert.equal(errorText("boom"), "boom");
    assert.equal(errorText(42), "42");
    assert.equal(errorText(undefined), "undefined");
  });

  test("names a value whose conversion throws", (): void => {
    assert.equal(errorText(Object.create(null)), "an uninspectable thrown value");
  });
});
