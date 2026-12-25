import assert from "node:assert/strict";

/** A number is an expected one within a tolerance. */
export function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} instead of ${expected} within ${tolerance}`);
}
