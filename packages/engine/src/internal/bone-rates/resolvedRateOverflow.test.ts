import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvedRateOverflow } from "./resolvedRateOverflow";

describe("resolvedRateOverflow", (): void => {
  test("flags either infinity and no finite value", (): void => {
    assert.equal(resolvedRateOverflow(Infinity), true);
    assert.equal(resolvedRateOverflow(-Infinity), true);
    assert.equal(resolvedRateOverflow(Number.MAX_VALUE * 2), true);
    assert.equal(resolvedRateOverflow(Number.MAX_VALUE), false);
    assert.equal(resolvedRateOverflow(-0), false);
  });
});
