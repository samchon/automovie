import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { rank } from "./rank";

describe("rank", () => {
  test("ranks smooth and dart vertices 0, creases 1 and corners 2", () => {
    assert.deepEqual([0, 1, 2, 3, 6].map(rank), [0, 0, 1, 2, 2]);
  });
});
