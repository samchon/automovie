import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multipleQuadrupedLameness } from "./multipleQuadrupedLameness";

describe("multipleQuadrupedLameness", (): void => {
  test("doubles the asymmetry with each grade from subtle", (): void => {
    assert.equal(multipleQuadrupedLameness("subtle"), 1);
    assert.equal(multipleQuadrupedLameness("mild"), 2);
    assert.equal(multipleQuadrupedLameness("moderate"), 4);
  });
});
