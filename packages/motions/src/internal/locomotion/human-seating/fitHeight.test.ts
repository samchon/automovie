import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fitHeight } from "./fitHeight";

/** A seat clearing the pelvis 0.3 m above the lowest trial, metres. */
function clearance(height: number): number {
  return height - 0.3;
}

describe("fitHeight", () => {
  test("returns the upper trial within the tolerance above the crossing", () => {
    const tolerance: number = 1e-3;
    const height: number | undefined = fitHeight({
      low: { height: 0, clearance: clearance(0) },
      high: { height: 1, clearance: clearance(1) },
      clearance,
      tolerance,
    });
    assert.ok(height !== undefined);
    // The upper trial clears the seat and lies no more than a tolerance past 0.3.
    assert.ok(clearance(height) > 0);
    assert.ok(height - 0.3 <= tolerance);
  });

  test("admits a lower trial that touches the seat exactly", () => {
    const height: number | undefined = fitHeight({
      low: { height: 0.3, clearance: 0 },
      high: { height: 1, clearance: clearance(1) },
      clearance,
      tolerance: 1e-3,
    });
    assert.ok(height !== undefined && height > 0.3 && height <= 0.301);
  });

  test("refuses a bracket that does not straddle the crossing", () => {
    // A positive lower trial, then an upper trial that only touches.
    assert.equal(
      fitHeight({
        low: { height: 0.5, clearance: clearance(0.5) },
        high: { height: 1, clearance: clearance(1) },
        clearance,
        tolerance: 1e-3,
      }),
      undefined,
    );
    assert.equal(
      fitHeight({
        low: { height: 0, clearance: clearance(0) },
        high: { height: 0.3, clearance: 0 },
        clearance,
        tolerance: 1e-3,
      }),
      undefined,
    );
  });
});
