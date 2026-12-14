import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { damped } from "./damped";

describe("damped", () => {
  test("adds the damping to the diagonal only, into a fresh matrix", () => {
    const A = [
      [1, 2],
      [3, 4],
    ];
    assert.deepEqual(damped(A, 0.5), [
      [1.5, 2],
      [3, 4.5],
    ]);
    assert.deepEqual(A, [
      [1, 2],
      [3, 4],
    ]);
  });
});
