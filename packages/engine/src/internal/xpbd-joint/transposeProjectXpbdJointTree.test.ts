import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { transposeProjectXpbdJointTree } from "./transposeProjectXpbdJointTree";

describe("transposeProjectXpbdJointTree", () => {
  test("swaps rows and columns of a rectangular matrix", () => {
    assert.deepEqual(
      transposeProjectXpbdJointTree([
        [1, 2, 3],
        [4, 5, 6],
      ]),
      [
        [1, 4],
        [2, 5],
        [3, 6],
      ],
    );
  });
});
