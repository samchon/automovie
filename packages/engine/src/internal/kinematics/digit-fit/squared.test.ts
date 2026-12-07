import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { squared } from "./squared";

describe("squared", () => {
  test("sums the squares of the residual", () => {
    assert.equal(squared([3, -4, 12]), 169);
    assert.equal(squared([]), 0);
  });
});
