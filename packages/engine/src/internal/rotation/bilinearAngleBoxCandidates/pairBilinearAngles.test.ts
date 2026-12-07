import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { pairBilinearAngles } from "./pairBilinearAngles";

describe("pairBilinearAngles", () => {
  test("pairs a flat coordinate list", () => {
    assert.deepEqual(pairBilinearAngles([1, 2, -3, 4]), [
      [1, 2],
      [-3, 4],
    ]);
  });

  test("pairs an empty list as no pairs", () => {
    assert.deepEqual(pairBilinearAngles([]), []);
  });

  test("keeps an unrepresentable result", () => {
    assert.equal(pairBilinearAngles(null), null);
  });
});
