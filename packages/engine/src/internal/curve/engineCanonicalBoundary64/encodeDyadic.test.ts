import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { encodeDyadic } from "./encodeDyadic";

describe("encodeDyadic", () => {
  test("writes a hexadecimal numerator and a binary exponent", () => {
    assert.equal(encodeDyadic({ n: 0n, e: 0 }), "d:0p0");
    assert.equal(encodeDyadic({ n: 3n, e: -2 }), "d:3p-2");
    assert.equal(encodeDyadic({ n: 255n, e: -10 }), "d:ffp-10");
  });
});
