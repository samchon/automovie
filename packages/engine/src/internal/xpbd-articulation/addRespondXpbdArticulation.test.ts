import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { addRespondXpbdArticulation } from "./addRespondXpbdArticulation";

describe("addRespondXpbdArticulation", () => {
  test("adds two matrices entry by entry", () => {
    assert.deepEqual(
      addRespondXpbdArticulation(
        [
          [1, 2],
          [3, 4],
        ],
        [
          [0.5, -2],
          [1, 0],
        ],
      ),
      [
        [1.5, 0],
        [4, 4],
      ],
    );
  });
});
