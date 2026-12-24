import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionStencil } from "@automovie/interface";

import { solveSubdivisionLimit } from "./solveSubdivisionLimit";

describe("solveSubdivisionLimit", () => {
  const stencil: IAutoMovieSubdivisionStencil = {
    count: 2,
    offsets: new Int32Array([0, 2, 4]),
    indices: new Int32Array([0, 1, 0, 1]),
    weights: new Float64Array([0.50025, 0.49975, 0.49975, 0.50025]),
  };
  const authored: number[] = [1, 2, -3, -1, -2, 3];

  test("meets its targets on a stiff stencil", () => {
    const targets: Float64Array = Float64Array.from(authored);
    const positions: Float64Array = new Float64Array(6);
    const residual: number = solveSubdivisionLimit({
      stencil,
      targets,
      positions,
      free: new Uint8Array([1, 1]),
      scratch: new Float64Array(6),
    });
    // The antisymmetric targets have eigenvalue 0.0005, so the controls are
    // 2,000 times the targets. The permitted 1e-10 of the 6 m extent grows by
    // the same factor.
    positions.forEach((value: number, index: number): void => {
      assert.ok(Math.abs(value - 2000 * authored[index]!) <= 2000 * 6e-10);
    });
    assert.ok(residual <= 6e-10);
    assert.deepEqual([...targets], authored);
  });

  test("returns the least miss where no controls can meet the targets", () => {
    // Both limits are the mean of the two controls. The targets are opposite, so the
    // nearest mean is 0, and each target is missed by its own length, sqrt(14).
    const positions: Float64Array = new Float64Array(6);
    const residual: number = solveSubdivisionLimit({
      stencil: { ...stencil, weights: new Float64Array([0.5, 0.5, 0.5, 0.5]) },
      targets: Float64Array.from(authored),
      positions,
      free: new Uint8Array([1, 1]),
      scratch: new Float64Array(6),
    });
    assert.ok(Math.abs(residual - Math.sqrt(14)) <= 1e-9, `${residual}`);
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(Math.abs(positions[axis]! + positions[3 + axis]!) <= 1e-9, `${positions[axis]}`);
  });

  test("keeps identity and pinned controls with zero free residual", () => {
    const identity: IAutoMovieSubdivisionStencil = {
      count: 2,
      offsets: new Int32Array([0, 1, 2]),
      indices: new Int32Array([0, 1]),
      weights: new Float64Array([1, 1]),
    };
    for (const [operator, free] of [
      [identity, [1, 1]],
      [stencil, [0, 0]],
    ] as const) {
      const positions: Float64Array = new Float64Array(6);
      assert.equal(
        solveSubdivisionLimit({
          stencil: operator,
          positions,
          targets: Float64Array.from(authored),
          free: Uint8Array.from(free),
          scratch: new Float64Array(6),
        }),
        0,
      );
      assert.deepEqual([...positions], authored);
    }
  });

  test("copies the converged controls into the caller's buffer, not its scratch", () => {
    // Each control's limit is half itself plus half its partner, so one
    // correction of the symmetric targets (1, 1) needs no second step.
    const half: IAutoMovieSubdivisionStencil = {
      count: 2,
      offsets: new Int32Array([0, 2, 4]),
      indices: new Int32Array([0, 1, 0, 1]),
      weights: new Float64Array([0.5, 0.5, 0.5, 0.5]),
    };
    const positions: Float64Array = new Float64Array(6).fill(9);
    const residual: number = solveSubdivisionLimit({
      stencil: half,
      targets: Float64Array.from([1, 1, 1, 1, 1, 1]),
      free: new Uint8Array([1, 1]),
      positions,
      scratch: new Float64Array(6),
    });
    assert.equal(residual, 0);
    assert.deepEqual([...positions], [1, 1, 1, 1, 1, 1]);
  });
});
