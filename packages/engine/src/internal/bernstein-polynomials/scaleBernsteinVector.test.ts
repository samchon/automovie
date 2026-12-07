import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { scaleBernsteinVector } from "./scaleBernsteinVector";

describe("scaleBernsteinVector", () => {
  test("scales every coefficient and keeps the degree", () => {
    assert.deepEqual(
      scaleBernsteinVector([[1, -2, 3], [0, 4, 0.5]], -2),
      [[-2, 4, -6], [-0, -8, -1]],
    );
  });
});
