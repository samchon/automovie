import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { trimNumber } from "./trimNumber";

describe("trimNumber", (): void => {
  test("keeps six significant digits and drops trailing zeros", (): void => {
    assert.equal(trimNumber(1 / 3), "0.333333");
    assert.equal(trimNumber(2.5), "2.5");
    assert.equal(trimNumber(-2), "-2");
    assert.equal(trimNumber(123456789), "123457000");
    assert.equal(trimNumber(1e-7), "1e-7");
  });
});
