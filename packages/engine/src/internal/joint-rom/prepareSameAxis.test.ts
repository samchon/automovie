import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSameAxis } from "./prepareSameAxis";

describe("prepareSameAxis", () => {
  test("matches the same frame, an equal frame and two absent frames", () => {
    const own = { sign: -1 as const, neutral: 10 };
    const same = prepareSameAxis(own);
    assert.equal(same(own), true);
    assert.equal(same({ sign: -1, neutral: 10 }), true);
    assert.equal(same({ sign: 1, neutral: 10 }), false);
    assert.equal(same({ sign: -1, neutral: 0 }), false);
    assert.equal(same(undefined), false);
    assert.equal(prepareSameAxis(undefined)(undefined), true);
  });
});
