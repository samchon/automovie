import { nclose, throwsError } from "@automovie/config";
import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanEyelidArches } from "./IHumanEyelidArches";
import { sampleHumanEyelidArches } from "./sampleHumanEyelidArches";

function syntheticArches(
  halfSpan: number,
  upperPeak: number,
  lowerDepth: number,
  tipFilletMm: number,
): IHumanEyelidArches {
  const xs: readonly number[] = [-1, -0.5, 0, 0.5, 1];
  return {
    tipFilletMm,
    upper: xs.map(
      (u: number): AutoMovieVector2Tuple => [
        u * halfSpan,
        upperPeak * (1 - u * u),
      ],
    ),
    lower: xs.map(
      (u: number): AutoMovieVector2Tuple => [
        u * halfSpan,
        -lowerDepth * (1 - u * u),
      ],
    ),
  };
}

describe("sampleHumanEyelidArches", () => {
  test("samples a closed counter-clockwise loop and preserves interior control points", () => {
    const arches: IHumanEyelidArches = syntheticArches(12, 4, 3, 0.5);
    const loop: AutoMovieVector2Tuple[] = sampleHumanEyelidArches(arches, 32);

    assert.strictEqual(loop.length, 64);
    // Upper midpoint (k = 16) sits at z = 0, y = upperPeak, well outside tipFilletMm.
    assert.ok(nclose(loop[16]![0], 0, 1e-12));
    assert.ok(nclose(loop[16]![1], 4, 1e-12));
    // Lower midpoint (k = 48) sits at z = 0, y = -lowerDepth.
    assert.ok(nclose(loop[48]![0], 0, 1e-12));
    assert.ok(nclose(loop[48]![1], -3, 1e-12));
    // Upper half stays strictly above lower half at matching interior lateral coordinates.
    for (let k: number = 2; k < 30; ++k) {
      assert.ok(loop[k]![1] > loop[64 - k]![1]);
    }
  });

  test("reproduces linear arches exactly on non-uniform knot spacing", () => {
    const knots: readonly number[] = [-10, -8, -1, 4, 10];
    const upperLine: (z: number) => number = (z: number): number => 2 + 0.15 * z;
    const lowerLine: (z: number) => number = (z: number): number => -3 - 0.1 * z;
    const arches: IHumanEyelidArches = {
      tipFilletMm: 0,
      upper: knots.map((z: number): AutoMovieVector2Tuple => [z, upperLine(z)]),
      lower: knots.map((z: number): AutoMovieVector2Tuple => [z, lowerLine(z)]),
    };
    const loop: AutoMovieVector2Tuple[] = sampleHumanEyelidArches(arches, 20);
    for (let k: number = 0; k < 20; ++k) {
      const [z, y]: AutoMovieVector2Tuple = loop[k]!;
      assert.ok(nclose(y, upperLine(z), 1e-12));
    }
    for (let k: number = 20; k < 40; ++k) {
      const [z, y]: AutoMovieVector2Tuple = loop[k]!;
      assert.ok(nclose(y, lowerLine(z), 1e-12));
    }
  });

  test("restricts canthal tip filleting to points within tipFilletMm of either tip", () => {
    const sharp: AutoMovieVector2Tuple[] = sampleHumanEyelidArches(
      syntheticArches(10, 5, 5, 0),
      40,
    );
    const filleted: AutoMovieVector2Tuple[] = sampleHumanEyelidArches(
      syntheticArches(10, 5, 5, 1.5),
      40,
    );

    // Lateral tip (index 0) moves inward slightly when filleted.
    assert.ok(filleted[0]![0] < sharp[0]![0]);
    // Medial tip (index 40) moves inward slightly when filleted.
    assert.ok(filleted[40]![0] > sharp[40]![0]);
    // Interior points well outside tipFilletMm remain unchanged.
    for (const idx of [10, 20, 30, 50, 60, 70]) {
      assert.ok(nclose(filleted[idx]![0], sharp[idx]![0], 1e-12));
      assert.ok(nclose(filleted[idx]![1], sharp[idx]![1], 1e-12));
    }
  });

  test("refuses degenerate arch definitions, non-increasing knots, or invalid counts", () => {
    assert.ok(
      throwsError(
        () =>
          sampleHumanEyelidArches(
            { upper: [[0, 0]], lower: [[0, 0], [1, 0]], tipFilletMm: 0 },
            8,
          ),
        "at least two control points",
      ),
    );
    assert.ok(
      throwsError(
        () => sampleHumanEyelidArches(syntheticArches(10, 3, 2, 0.5), 1),
        "at least two samples",
      ),
    );
    assert.ok(
      throwsError(
        () => sampleHumanEyelidArches(syntheticArches(10, 3, 2, -0.1), 8),
        "tipFilletMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          sampleHumanEyelidArches(
            {
              tipFilletMm: 0,
              upper: [
                [-5, 0],
                [0, 2],
                [0, 1],
                [5, 0],
              ],
              lower: [
                [-5, 0],
                [5, 0],
              ],
            },
            8,
          ),
        "strictly increase",
      ),
    );
  });
});
