import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blend } from "./blend";

describe("blend", (): void => {
  test("returns either end exactly at 0 and 1", (): void => {
    assert.equal(blend(0.1, 0.7, 0), 0.1);
    assert.equal(blend(0.1, 0.7, 1), 0.7);
    // The affine form would multiply the unused infinite end by zero.
    assert.equal(blend(Infinity, 1, 1), 1);
    assert.equal(blend(1, Infinity, 0), 1);
  });

  test("interpolates affinely between the ends", (): void => {
    assert.equal(blend(2, 6, 0.25), 3);
    assert.equal(blend(-4, 4, 0.5), 0);
  });
});
