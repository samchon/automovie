import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { mobile } from "./mobile";

describe("mobile", (): void => {
  test("keeps an immobile axis, a closed interval or a point immobile", (): void => {
    assert.equal(mobile(null), false);
    assert.equal(mobile({ min: 15, max: 15 }), false);
  });

  test("reads any interval of nonzero width as mobile", (): void => {
    assert.equal(mobile({ min: -1, max: 1 }), true);
  });
});
