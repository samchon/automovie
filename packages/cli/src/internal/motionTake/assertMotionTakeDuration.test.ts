import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { assertMotionTakeDuration } from "./assertMotionTakeDuration";

const SHOTS = [
  { id: "A", duration: 9 },
  { id: "B", duration: 2 },
];

describe("assertMotionTakeDuration", () => {
  test("admits a performance that ends with its authored shot", () => {
    assert.doesNotThrow(() => assertMotionTakeDuration("B", 2, SHOTS));
  });

  test("refuses a performance whose end differs from its shot, or a shot never authored", () => {
    for (const [shot, end] of [
      ["B", 2.5],
      ["B", 9],
      ["C", 2],
    ] as const)
      assert.throws(() => assertMotionTakeDuration(shot, end, SHOTS), {
        message: `take-anchor: Human and editorial durations differ for ${shot}`,
      });
  });
});
