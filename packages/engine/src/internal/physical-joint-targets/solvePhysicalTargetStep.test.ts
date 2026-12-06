import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { solvePhysicalTargetStep } from "./solvePhysicalTargetStep";

describe("solvePhysicalTargetStep", () => {
  it("shares the correction among free columns and ignores constant residuals", () => {
    // Two equal unit columns split the unit error; the minimum-norm step is -1/2 each.
    const [first, second, zero] = solvePhysicalTargetStep({
      columns: [[1, 0], [1, 0], [0, 0]],
      errors: [1, 100],
      coordinates: Array.from({ length: 3 }, () => ({ value: 0, minimum: -2, maximum: 2 })),
      damping: 0.001,
    });
    close(first!, -0.5, 1e-5);
    close(second!, -0.5, 1e-5);
    assert.equal(zero, 0);
  });

  it("redirects either blocked correction to the free column", () => {
    for (const [error, minimum, maximum] of [[1, 0, 2], [-1, -2, 0]] as const) {
      const [blocked, free] = solvePhysicalTargetStep({
        columns: [[1], [1]],
        errors: [error],
        coordinates: [
          { value: 0, minimum, maximum },
          { value: 0, minimum: -2, maximum: 2 },
        ],
        damping: 0.001,
      });
      assert.equal(blocked, 0);
      close(free!, -error, 1e-5);
    }
  });

  it("holds a fixed coordinate", () => {
    assert.deepEqual(
      solvePhysicalTargetStep({
        columns: [[1]],
        errors: [1],
        coordinates: [{ value: 0, minimum: 0, maximum: 0 }],
        damping: 0.001,
      }),
      [0],
    );
  });
});

function close(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}
