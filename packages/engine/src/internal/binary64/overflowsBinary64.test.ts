import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { overflowsBinary64 } from "./overflowsBinary64";

describe("overflowsBinary64", () => {
  test("flags only the two infinities", () => {
    assert.equal(overflowsBinary64(Number.MAX_VALUE * 2), true);
    assert.equal(overflowsBinary64(-Number.MAX_VALUE * 2), true);
    assert.equal(overflowsBinary64(Number.MAX_VALUE), false);
    assert.equal(overflowsBinary64(0), false);
  });
});
