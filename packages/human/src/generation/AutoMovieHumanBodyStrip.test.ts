import { vclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanBodyStrip } from "./AutoMovieHumanBodyStrip";

type V = AutoMovieVector3Tuple;

const near = (a: readonly number[], b: readonly number[], eps: number): boolean =>
  vclose({ x: a[0]!, y: a[1]!, z: a[2]! }, { x: b[0]!, y: b[1]!, z: b[2]! }, eps);

/** A space cubic `a + b w + c w^2 + d w^3`. */
const [A, B, C, D]: V[] = [[2, -1, 4], [10, 3, -6], [-4, 8, 1], [5, -2, 3]];
const cubic = (w: number): V => [0, 1, 2].map((k: number): number => A[k]! + B[k]! * w + C[k]! * w * w + D[k]! * w * w * w) as V;

/** The cubic's blossom (polar form) at three arguments. */
function blossom(u1: number, u2: number, u3: number): V {
  return [0, 1, 2].map(
    (k: number): number =>
      A[k]! + (B[k]! * (u1 + u2 + u3)) / 3 + (C[k]! * (u1 * u2 + u1 * u3 + u2 * u3)) / 3 + D[k]! * u1 * u2 * u3,
  ) as V;
}

/**
 * Control rows of the cubic on a clamped uniform knot vector of `n` rows: each
 * row is the blossom at its three consecutive inner knots.
 */
function rows(n: number): V[] {
  const spans: number = n - 3;
  const knots: number[] = [0, 0, 0, ...Array.from({ length: spans + 1 }, (_: unknown, i: number): number => i / spans), 1, 1, 1];
  return Array.from({ length: n }, (_: unknown, i: number): V => blossom(knots[i + 1]!, knots[i + 2]!, knots[i + 3]!));
}

/**
 * A strip column read from its control rows.
 *
 * Scenarios:
 *
 * 1. Rows at a cubic's blossoms reproduce the cubic everywhere on the column,
 *    for any number of rows, so the edge rows set from the edges' jets carry
 *    those jets.
 * 2. The column starts at its first row, ends at its last, and holds them
 *    beyond its ends.
 */
describe("AutoMovieHumanBodyStrip", (): void => {
  test("reproduces a cubic from its blossoms", (): void => {
    for (const n of [6, 7, 9]) {
      const control: V[] = rows(n);
      // The documented edge rows are the blossoms at (0, 0, h) and (0, h, 2h).
      const h: number = 1 / (n - 3);
      assert.ok(near(control[1]!, B.map((b: number, k: number): number => A[k]! + (h * b) / 3), 1e-12));
      for (const w of [0, 0.07, 0.31, 0.5, 0.64, 0.98, 1])
        assert.ok(near(AutoMovieHumanBodyStrip.point(control, w), cubic(w), 1e-10), `${n} ${w}`);
    }
  });

  test("starts and ends on its edge rows and holds them beyond", (): void => {
    const control: V[] = rows(8);
    assert.ok(near(AutoMovieHumanBodyStrip.point(control, 0), control[0]!, 1e-12));
    assert.ok(near(AutoMovieHumanBodyStrip.point(control, 1), control.at(-1)!, 1e-12));
    assert.ok(near(AutoMovieHumanBodyStrip.point(control, -0.4), control[0]!, 1e-12));
    assert.ok(near(AutoMovieHumanBodyStrip.point(control, 1.7), control.at(-1)!, 1e-12));
  });
});
