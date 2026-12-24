import assert from "node:assert/strict";
import { test } from "vitest";

import { readMotionModule } from "./readMotionModule";

test("the exports of a prepared module tell its form, and declarations without a target are refused", (): void => {
  const rates = [{ numerator: 24, denominator: 1 }];
  assert.deepEqual(readMotionModule({ declarations: [], staging: "barrier" }),
    { type: "staging", declarations: [], staging: "barrier" });
  assert.deepEqual(readMotionModule({ declarations: [], performance: "take", rates }),
    { type: "performance", declarations: [], performance: "take", rates });
  for (const value of [null, 0, "text", [1], new Map(), { performance: "take", rates }])
    assert.deepEqual(readMotionModule(value), { type: "value", value });
  assert.throws(() => readMotionModule(undefined), /must default-export the value/u);
  for (const value of [
    { declarations: [] }, { declarations: [], performance: "take" }, { declarations: {}, staging: "barrier" },
    { declarations: [], staging: null }, { declarations: [], staging: "barrier", performance: "take", rates },
  ]) assert.throws(() => readMotionModule(value), /\{ declarations, staging \}/u);
});
