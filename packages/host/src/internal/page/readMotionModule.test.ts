import assert from "node:assert/strict";
import { test } from "vitest";

import { readMotionModule } from "./readMotionModule";

test("the exports of a prepared module tell its form, and declarations without a target are refused", (): void => {
  assert.deepEqual(readMotionModule({ declarations: [], staging: "barrier" }),
    { type: "staging", declarations: [], staging: "barrier" });
  for (const value of [null, 0, "text", [1], new Map(), { staging: "barrier" }])
    assert.deepEqual(readMotionModule(value), { type: "value", value });
  assert.throws(() => readMotionModule(undefined), /must default-export the value/u);
  for (const value of [
    { declarations: [] }, { declarations: {}, staging: "barrier" }, { declarations: [], staging: null },
  ]) assert.throws(() => readMotionModule(value), /\{ declarations, staging \}/u);
});
