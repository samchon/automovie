import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { midpoint } from "./midpoint";

describe("midpoint", () => {
  test("halves the sum and stays finite where the sum would overflow", () => {
    assert.equal(midpoint(-6, 2), -2);
    for (const extreme of [Number.MAX_VALUE, -Number.MAX_VALUE]) assert.equal(midpoint(extreme, extreme), extreme);
  });
});
