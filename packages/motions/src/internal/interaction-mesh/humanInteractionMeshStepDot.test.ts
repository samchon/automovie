import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanInteractionMeshStepDot } from "./humanInteractionMeshStepDot";

describe("humanInteractionMeshStepDot", () => {
  test("gives zero for orthogonal vectors and the squared norm of a vector with itself", () => {
    assert.equal(humanInteractionMeshStepDot(Float64Array.of(1, 0, 0), Float64Array.of(0, 2, 0)), 0);
    assert.equal(humanInteractionMeshStepDot(Float64Array.of(3, 4), Float64Array.of(3, 4)), 25);
  });

  test("is symmetric and linear in either argument", () => {
    const a: Float64Array = Float64Array.of(1, -2, 3, 0.5);
    const b: Float64Array = Float64Array.of(-4, 1, 2, 8);
    assert.equal(humanInteractionMeshStepDot(a, b), humanInteractionMeshStepDot(b, a));
    assert.equal(humanInteractionMeshStepDot(a.map((v: number) => 2 * v), b), 2 * humanInteractionMeshStepDot(a, b));
  });

  test("gives zero for empty vectors", () => {
    assert.equal(humanInteractionMeshStepDot(new Float64Array(0), new Float64Array(0)), 0);
  });
});
