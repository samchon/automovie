import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { subtract } from "./subtract";

describe("subtract", () => {
  test("subtracts componentwise", () => {
    assert.deepEqual(subtract([3, 2, 1], [1, 2, 3]), [2, 0, -2]);
  });
});
