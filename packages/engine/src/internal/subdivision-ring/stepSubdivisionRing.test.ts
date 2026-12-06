import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stepSubdivisionRing } from "./stepSubdivisionRing";

// Regular valence-4 ring on z = x^2 + y^2: edges on the axes, diagonals between them, counter-clockwise.
const paraboloid = (sharpness: number[] = [0, 0, 0, 0]) => ({
  centre: [0, 0, 0],
  edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1],
  diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2, 1, -1, 2],
  sharpness,
});
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("stepSubdivisionRing", () => {
  test("refines the points and decays each sharpness by one level", () => {
    const step = stepSubdivisionRing(paraboloid([2, 0, 0.5, 12]));
    assert.deepEqual(step.sharpness, [1, 0, 0, 10]);
    near(step.diagonals.slice(0, 3), [0.5, 0.5, 1]);
  });
});
