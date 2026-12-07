import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAxisSum } from "./IAxisSum";
import { accumulateAxis } from "./accumulateAxis";

describe("accumulateAxis", () => {
  test("adds a set value by its weight and skips an unset one", () => {
    const sum: IAxisSum = { weight: 0, weighted: 0 };
    accumulateAxis(sum, 0.25, 4);
    accumulateAxis(sum, 5, null);
    accumulateAxis(sum, 0.75, 8);
    assert.deepEqual(sum, { weight: 1, weighted: 7 });
  });
});
