import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { readPushAxis } from "./readPushAxis";

describe("readPushAxis", () => {
  it("reads an absent or zero push as rest", () => {
    assert.deepEqual([readPushAxis(undefined), readPushAxis(0), readPushAxis(-3)], [null, null, -3]);
  });
});
