import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { integerWithin } from "./integerWithin";

describe("integerWithin", (): void => {
  test("admits integers at and between both inclusive bounds", (): void => {
    assert.equal(integerWithin(1, 1, 12), true);
    assert.equal(integerWithin(12, 1, 12), true);
    assert.equal(integerWithin(6, 1, 12), true);
  });

  test("refuses fractions and values outside the bounds", (): void => {
    assert.equal(integerWithin(0, 1, 12), false);
    assert.equal(integerWithin(13, 1, 12), false);
    assert.equal(integerWithin(1.5, 1, 12), false);
  });
});
