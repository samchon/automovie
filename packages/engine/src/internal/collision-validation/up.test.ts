import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { up } from "./up";

describe("up", (): void => {
  test("steps a finite value to the next binary64 above it", (): void => {
    assert.equal(up(1), 1 + Number.EPSILON);
    assert.equal(up(-1), -1 + Number.EPSILON / 2);
  });

  test("steps zero to the least subnormal and keeps infinity", (): void => {
    assert.equal(up(0), Number.MIN_VALUE);
    assert.equal(up(Infinity), Infinity);
  });

  test("steps the largest finite value to infinity", (): void => {
    assert.equal(up(Number.MAX_VALUE), Infinity);
  });
});
