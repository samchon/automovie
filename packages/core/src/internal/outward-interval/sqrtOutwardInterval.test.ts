import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sqrtOutwardInterval } from "./sqrtOutwardInterval";

describe("sqrtOutwardInterval", () => {
  test("encloses the roots of both ends", () => {
    // The roots are 2 and 3: below 2 the spacing is 2^-52, in [2, 4) it is 2^-51.
    assert.deepEqual(sqrtOutwardInterval([4, 9]), [2 - 2 ** -52, 3 + 2 ** -51]);
  });

  test("clips the part below zero and refuses a range without a root", () => {
    assert.equal(sqrtOutwardInterval([-1, 9])[0], 0);
    assert.throws(() => sqrtOutwardInterval([-2, -1]));
  });
});
