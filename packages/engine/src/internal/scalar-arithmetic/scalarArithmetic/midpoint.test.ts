import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { midpoint } from "./midpoint";

describe("midpoint", () => {
  test("reads the halfway value", () => {
    assert.equal(midpoint(1, 3), 2);
    assert.equal(midpoint(-4, 2), -1);
  });

  test("stays finite where the plain sum overflows", () => {
    assert.equal(midpoint(Number.MAX_VALUE, Number.MAX_VALUE), Number.MAX_VALUE);
    assert.equal(midpoint(-Number.MAX_VALUE, -Number.MAX_VALUE), -Number.MAX_VALUE);
  });
});
