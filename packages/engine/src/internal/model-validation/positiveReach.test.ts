import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { positiveReach } from "./positiveReach";

describe("positiveReach", (): void => {
  test("returns the reach above zero, or zero", (): void => {
    assert.equal(positiveReach({ min: -1, max: 0.75 }), 0.75);
    assert.equal(positiveReach({ min: -1, max: -0.25 }), 0);
    assert.equal(positiveReach(null), 0);
  });
});
