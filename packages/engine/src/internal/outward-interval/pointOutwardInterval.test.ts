import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { pointOutwardInterval } from "./pointOutwardInterval";

describe("pointOutwardInterval", () => {
  test("encloses a literal value exactly", () => {
    assert.deepEqual(pointOutwardInterval(-2.5), [-2.5, -2.5]);
  });
});
