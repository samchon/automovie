import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { oneProjectileShapeDepartureNorm } from "./oneProjectileShapeDepartureNorm";

describe("oneProjectileShapeDepartureNorm", () => {
  test("bounds the one-norm from above", () => {
    const norm = oneProjectileShapeDepartureNorm({ x: 0.1, y: -0.2, z: 0.3 });
    assert.ok(norm > 0.6);
    assert.ok(norm - 0.6 < 1e-15);
  });

  test("bounds a zero vector by the smallest positive value", () => {
    const norm = oneProjectileShapeDepartureNorm({ x: 0, y: 0, z: 0 });
    assert.ok(norm > 0 && norm < 1e-300);
  });
});
