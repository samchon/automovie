import assert from "node:assert/strict";

/** Two measures of one exact construction agree to a nanometre. */
export function assertNear(actual: number, expected: number, what: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${what}: ${actual} instead of ${expected}`);
}
