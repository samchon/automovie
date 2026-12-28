import assert from "node:assert/strict";

/** Check three coordinates in one unit, each within the stated tolerance. */
export function assertTriple(
  actual: readonly [number, number, number],
  expected: readonly [number, number, number],
  what: string,
  tolerance: number = 1e-6,
): void {
  assert.ok(
    actual.every((value, axis) => Math.abs(value - expected[axis]!) <= tolerance),
    `${what}: [${actual.join(", ")}] instead of [${expected.join(", ")}]`,
  );
}
