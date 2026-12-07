import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
