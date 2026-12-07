import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { accumulatedAxis } from "./accumulatedAxis";

describe("accumulatedAxis", () => {
  test("divides the weighted sum by the weight, and leaves an unweighted axis unset", () => {
    assert.equal(accumulatedAxis({ weight: 0.5, weighted: 3 }), 6);
    assert.equal(accumulatedAxis({ weight: 0, weighted: 0 }), null);
  });
});
