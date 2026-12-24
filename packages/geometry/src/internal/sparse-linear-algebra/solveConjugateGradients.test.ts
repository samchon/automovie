import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IConjugateGradientSystem } from "./IConjugateGradientSystem";
import { solveConjugateGradients } from "./solveConjugateGradients";

/** A chain of springs held at both ends: 2 on the diagonal, -1 beside it. */
function chain(
  rows: number,
  load: Float64Array,
  channels: number,
): IConjugateGradientSystem {
  return {
    diagonal: new Float64Array(rows).fill(2),
    load,
    channels,
    tolerance: 1e-24,
    limit: rows,
    apply(from: Float64Array, to: Float64Array): void {
      for (let k: number = 0; k < from.length; ++k)
        to[k] =
          2 * from[k]! - (from[k - channels] ?? 0) - (from[k + channels] ?? 0);
    },
  };
}

describe("solveConjugateGradients", (): void => {
  test("finds the bending of a chain under one load", (): void => {
    // The chain holds x(i) = (i + 1)(rows - i) / 2 under a unit load.
    const rows: number = 12;
    const answer: Float64Array = solveConjugateGradients(
      chain(rows, new Float64Array(rows).fill(1), 1),
    );
    answer.forEach((value: number, i: number): void => {
      assert.ok(Math.abs(value - ((i + 1) * (rows - i)) / 2) < 1e-10);
    });
  });

  test.each([1, 2, 3, 5])("answers each of %i loads as if it were alone", (channels: number): void => {
    const rows: number = 9;
    const loads: Float64Array[] = Array.from(
      { length: channels },
      (_: unknown, c: number): Float64Array =>
        // The second load is none, so the channels end at different steps.
        Float64Array.from({ length: rows }, (__: unknown, i: number): number =>
          c === 1 ? 0 : Math.sin((c + 1) * (i + 1)),
        ),
    );
    const together: Float64Array = solveConjugateGradients(
      chain(
        rows,
        Float64Array.from(
          { length: rows * channels },
          (_: unknown, k: number): number =>
            loads[k % channels]![Math.floor(k / channels)]!,
        ),
        channels,
      ),
    );
    loads.forEach((load: Float64Array, c: number): void => {
      const alone: Float64Array = solveConjugateGradients(chain(rows, load, 1));
      alone.forEach((value: number, i: number): void => {
        assert.equal(together[channels * i + c], value);
      });
    });
  });

  test("keeps zero where the matrix gives no positive energy", (): void => {
    const answer: Float64Array = solveConjugateGradients({
      diagonal: Float64Array.of(1, 1),
      load: Float64Array.of(1, 1),
      channels: 1,
      tolerance: 1e-24,
      limit: 2,
      apply: (_: Float64Array, to: Float64Array): void => {
        to.fill(0);
      },
    });
    assert.deepEqual([...answer], [0, 0]);
  });
});
