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

  test("matches generic apply bitwise across 1/2/3/4 CSR channels, visits each CSR edge once per step, divides once per row/update, and skips apply on zero load", (): void => {
    const rows: number = 10;
    const diagonal: Float64Array = new Float64Array(rows).fill(2);
    const start: Int32Array = new Int32Array(rows + 1);
    const neighbourList: number[] = [];
    const couplingList: number[] = [];
    for (let i: number = 0; i < rows; ++i) {
      if (i > 0) {
        neighbourList.push(i - 1);
        couplingList.push(1);
      }
      if (i + 1 < rows) {
        neighbourList.push(i + 1);
        couplingList.push(1);
      }
      start[i + 1] = neighbourList.length;
    }
    const neighbour: Int32Array = Int32Array.from(neighbourList);
    const coupling: Float64Array = Float64Array.from(couplingList);
    const edges: number = coupling.length;

    for (const channels of [1, 2, 3, 4] as const) {
      const load: Float64Array = new Float64Array(rows * channels);
      for (let i: number = 0; i < rows; ++i) {
        for (let c: number = 0; c < channels; ++c) {
          // Include a zero channel, signed-zero entries, and distinct RHS magnitudes.
          load[channels * i + c] =
            c === 1 ? (i % 2 === 0 ? -0 : 0) : (c + 1) * Math.sin((c + 2) * (i + 1));
        }
      }
      let genericSteps: number = 0;
      const genericAnswer: Float64Array = solveConjugateGradients({
        diagonal,
        load,
        channels,
        tolerance: 1e-24,
        limit: rows,
        apply(from: Float64Array, to: Float64Array): void {
          ++genericSteps;
          for (let i: number = 0; i < rows; ++i) {
            const at: number = channels * i;
            for (let c: number = 0; c < channels; ++c) to[at + c] = diagonal[i]! * from[at + c]!;
            for (let e: number = start[i]!; e < start[i + 1]!; ++e) {
              const other: number = channels * neighbour[e]!;
              for (let c: number = 0; c < channels; ++c)
                to[at + c] = to[at + c]! - coupling[e]! * from[other + c]!;
            }
          }
        },
      });

      let edgeReads: number = 0;
      let diagReads: number = 0;
      let applyCalls: number = 0;
      const countedCoupling: Float64Array = new Proxy(coupling, {
        get(target: Float64Array, prop: string | symbol): unknown {
          if (typeof prop === "string" && Number.isInteger(Number(prop))) ++edgeReads;
          return Reflect.get(target, prop, target);
        },
      });
      const countedDiagonal: Float64Array = new Proxy(diagonal, {
        get(target: Float64Array, prop: string | symbol): unknown {
          if (typeof prop === "string" && Number.isInteger(Number(prop))) ++diagReads;
          return Reflect.get(target, prop, target);
        },
      });
      const csrAnswer: Float64Array = solveConjugateGradients({
        diagonal: countedDiagonal,
        load,
        channels,
        tolerance: 1e-24,
        limit: rows,
        csr: { start, neighbour, coupling: countedCoupling },
        apply(): void {
          ++applyCalls;
        },
      });
      assert.equal(applyCalls, 0);
      assert.equal(csrAnswer.length, genericAnswer.length);
      for (let k: number = 0; k < genericAnswer.length; ++k) {
        assert.ok(
          Object.is(csrAnswer[k], genericAnswer[k]),
          `channels=${channels} k=${k}: ${csrAnswer[k]} vs ${genericAnswer[k]}`,
        );
      }
      // Exactly 1 CSR edge visit per step, and diagonal read once in init + once in SpMV + once in residual update (0 in direction update).
      assert.equal(edgeReads, genericSteps * edges);
      assert.equal(diagReads, rows + genericSteps * (2 * rows));
    }

    // Zero load skips apply and CSR traversal completely.
    let zeroApplyCalls: number = 0;
    const zeroAnswer: Float64Array = solveConjugateGradients({
      diagonal,
      load: new Float64Array(rows * 4),
      channels: 4,
      tolerance: 1e-24,
      limit: rows,
      apply(): void {
        ++zeroApplyCalls;
      },
    });
    assert.equal(zeroApplyCalls, 0);
    for (let k: number = 0; k < zeroAnswer.length; ++k) assert.ok(Object.is(zeroAnswer[k], 0));
  });
});
