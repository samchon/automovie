import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanHandBonesCrease } from "./humanHandBonesCrease";

const TOLERANCE: number = 1e-12;

describe("humanHandBonesCrease", () => {
  test("carries what the palm leaves past the wrist offset and the MCP reach onto the proximal phalanx", () => {
    // Palm 100 mm, wrist offset 1.5 mm, MCP 80 mm from the wrist: 18.5 mm
    // along the MCP-to-PIP direction, which is +y here.
    const crease: number[] = humanHandBonesCrease([0, 0, 0], [80, 0, 0], [80, 40, 0], 100);
    near(crease, [80, 18.5, 0]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
