import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";

// Regular valence-4 ring on z = x^2 + y^2: edges on the axes, diagonals between them, counter-clockwise.
const paraboloid = (sharpness: number[] = [0, 0, 0, 0]) => ({
  centre: [0, 0, 0],
  edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1],
  diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2, 1, -1, 2],
  sharpness,
});
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("prepareSubdivisionRingStep", () => {
  test("refines a smooth regular ring by the Catmull-Clark face, edge and vertex rules", () => {
    const ring = paraboloid();
    const step = prepareSubdivisionRingStep(ring.sharpness, 4)(ring);
    // Face points average their quad; edge points average ends and adjacent face points;
    // the vertex takes (n - 2) / n of itself and 1 / n^2 of each edge and face point.
    near(step.diagonals, [0.5, 0.5, 1, -0.5, 0.5, 1, -0.5, -0.5, 1, 0.5, -0.5, 1]);
    near(step.edges, [0.5, 0, 0.75, 0, 0.5, 0.75, -0.5, 0, 0.75, 0, -0.5, 0.75]);
    near(step.centre, [0, 0, 0.5]);
  });

  test("splits a crease edge at its midpoint and moves the centre by the crease mask (3/4, 1/8, 1/8)", () => {
    const ring = paraboloid([2, 0, 2, 0]);
    const step = prepareSubdivisionRingStep(ring.sharpness, 4)(ring);
    near(step.edges.slice(0, 3), [0.5, 0, 0.5]);
    near(step.edges.slice(6, 9), [-0.5, 0, 0.5]);
    near(step.edges.slice(3, 6), [0, 0.5, 0.75]);
    near(step.centre, [0, 0, 0.25]);
  });

  test("blends the smooth and crease edge rules by fractional sharpness", () => {
    const ring = paraboloid([0.25, 0, 0, 0]);
    const step = prepareSubdivisionRingStep(ring.sharpness, 4)(ring);
    // 3/4 of the smooth point (0.5, 0, 0.75) plus 1/4 of the midpoint (0.5, 0, 0.5).
    near(step.edges.slice(0, 3), [0.5, 0, 0.6875]);
  });
});
