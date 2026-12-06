import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isNormalBinary64 } from "./isNormalBinary64";

describe("isNormalBinary64", () => {
  test("separates normal magnitudes from subnormals and zero", () => {
    assert.equal(isNormalBinary64(2 ** -1022), true);
    assert.equal(isNormalBinary64(-(2 ** -1022)), true);
    assert.equal(isNormalBinary64(2 ** -1022 - Number.MIN_VALUE), false);
    assert.equal(isNormalBinary64(Number.MIN_VALUE), false);
    assert.equal(isNormalBinary64(-0), false);
    assert.equal(isNormalBinary64(1), true);
  });
});
