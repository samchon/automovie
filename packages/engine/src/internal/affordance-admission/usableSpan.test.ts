import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { usableSpan } from "./usableSpan";

describe("usableSpan", (): void => {
  test("returns the signed width, halving both ends when it overflows", (): void => {
    assert.equal(usableSpan(1, 4), 3);
    assert.equal(usableSpan(4, 1), -3);
    assert.equal(usableSpan(-Number.MAX_VALUE, Number.MAX_VALUE), Number.MAX_VALUE);
  });
});
