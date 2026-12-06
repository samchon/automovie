import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scaledRatio } from "./scaledRatio";

describe("scaledRatio", () => {
  test("reads zero for a zero rise, even over a zero width", () => {
    assert.equal(scaledRatio(0, 1, 0), 0);
  });

  test("scales an ordinary quotient", () => {
    assert.equal(scaledRatio(6, 0.5, 3), 1);
  });

  test("divides the scale first where the quotient overflows", () => {
    const rise: number = Number.MAX_VALUE / 2;
    // rise / 2^-10 overflows; rise · (2^-10 / 2^-10) does not.
    assert.equal(scaledRatio(rise, 2 ** -10, 2 ** -10), rise);
  });
});
