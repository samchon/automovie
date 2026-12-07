import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { shortestDegrees } from "./shortestDegrees";

describe("shortestDegrees", () => {
  test("wraps an angle into (-180, 180]", () => {
    assert.equal(shortestDegrees(190), -170);
    assert.equal(shortestDegrees(370), 10);
    assert.equal(shortestDegrees(-180), 180);
    assert.equal(shortestDegrees(540), 180);
  });
});
