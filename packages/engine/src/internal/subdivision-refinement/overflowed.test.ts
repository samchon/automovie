import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { overflowed } from "./overflowed";

describe("overflowed", () => {
  test("passes finite sums and refuses overflow", () => {
    overflowed(Number.MAX_VALUE);
    overflowed(-0);
    assert.throws(() => overflowed(Infinity), /must remain finite/);
    assert.throws(() => overflowed(-Infinity), /must remain finite/);
  });
});
