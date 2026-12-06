import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundContact } from "./roundContact";

describe("roundContact", () => {
  test("rounds to six decimals", () => {
    assert.equal(roundContact(0.1234564), 0.123456);
    assert.equal(roundContact(0.1234565), 0.123457);
    assert.equal(roundContact(-2.0000004), -2);
  });
});
