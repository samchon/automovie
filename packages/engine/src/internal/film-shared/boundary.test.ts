import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundary } from "./boundary";

describe("boundary", (): void => {
  test("multiplies the frame index by the ticks per frame", (): void => {
    assert.equal(boundary(0, 3750), 0);
    assert.equal(boundary(24, 3750), 90000);
  });

  test("negative or unsafe positions return null", (): void => {
    assert.equal(boundary(-1, 1), null);
    assert.equal(boundary(1.5, 1), null);
    assert.equal(boundary(Number.MAX_SAFE_INTEGER + 1, 1), null);
  });

  test("a non-positive or fractional step returns null", (): void => {
    assert.equal(boundary(1, 0), null);
    assert.equal(boundary(1, -3750), null);
    assert.equal(boundary(1, 0.5), null);
  });

  test("a product beyond the safe integer range returns null", (): void => {
    assert.equal(boundary(2 ** 52, 1), 2 ** 52);
    assert.equal(boundary(2 ** 52, 2), null);
  });
});
