import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanSegmentFrameMultiplyVector } from "./humanSegmentFrameMultiplyVector";

describe("humanSegmentFrameMultiplyVector", () => {
  test("dots each row with the vector", () => {
    assert.deepEqual(
      humanSegmentFrameMultiplyVector(
        [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
        [1, -1, 2],
      ),
      [5, 11, 17],
    );
  });
});
