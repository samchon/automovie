import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { down } from "./down";

describe("down", (): void => {
  test("steps a finite value to the next binary64 below it", (): void => {
    assert.equal(down(1), 1 - Number.EPSILON / 2);
    assert.equal(down(-1), -1 - Number.EPSILON);
  });

  test("steps zero to the negative least subnormal and keeps minus infinity", (): void => {
    assert.equal(down(0), -Number.MIN_VALUE);
    assert.equal(down(-Infinity), -Infinity);
  });
});
