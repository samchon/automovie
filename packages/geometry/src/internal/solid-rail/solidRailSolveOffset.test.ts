import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { solidRailSolveOffset } from "./solidRailSolveOffset";

/* The unit circle in z = 0 walked by arc length, with chart direction (1, 0). */
const circle = (l: number): IAutoMovieSolidSurface.IJet => ({
  p: [Math.cos(l), Math.sin(l), 0],
  u: [-Math.sin(l), Math.cos(l), 0],
  v: [0, 0, 1],
  uu: [-Math.cos(l), -Math.sin(l), 0],
  uv: [0, 0, 0],
  vv: [0, 0, 0],
});
/* The line x = 2 l. */
const line = (l: number): IAutoMovieSolidSurface.IJet => ({ p: [2 * l, 0, 0], u: [2, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] });

describe("solidRailSolveOffset", () => {
  test("finds the rising chord when a varying chart speed carries the first trial beyond the turn", () => {
    // A unit circle at angle l + a l² has initial speed one. At l = 1
    // both trials recede, one above and one below the requested chord.
    for (const a of [4, 5]) {
      let reads: number = 0;
      const along = (l: number): IAutoMovieSolidSurface.IJet => {
        ++reads;
        assert.ok(l >= 0 && l <= 1);
        const jet: IAutoMovieSolidSurface.IJet = circle(l + a * l * l);
        const speed: number = 1 + 2 * a * l;
        return {
          ...jet,
          u: [jet.u[0] * speed, jet.u[1] * speed, 0],
          uu: [
            jet.uu[0] * speed * speed + 2 * a * jet.u[0],
            jet.uu[1] * speed * speed + 2 * a * jet.u[1],
            0,
          ],
        };
      };
      const root: number | null = solidRailSolveOffset(along, [1, 0], [1, 0, 0], 1, 40, 1e-12);
      assert.ok(root !== null && Math.abs(root + a * root * root - Math.PI / 3) < 1e-12);
      assert.ok(reads <= 42); // Origin, iteration budget and optional final correction.
      reads = 0;
      assert.equal(solidRailSolveOffset(along, [1, 0], [1, 0, 0], 1, 1, 1e-12), null);
      assert.equal(reads, 2);
    }
    let straight: number = 0;
    assert.equal(solidRailSolveOffset((l: number): IAutoMovieSolidSurface.IJet => {
      ++straight;
      return line(l);
    }, [1, 0], [0, 0, 0], 2, 40, 1e-12), 1);
    assert.equal(straight, 2);
  });

  test("keeps a bracketed chord on the forward ray when Newton overshoots", () => {
    // A straight rail with a smoothstep change of speed. At l=1 the
    // distance is 3 and the speed is 1, so Newton would step to -1.
    const rail = (l: number): IAutoMovieSolidSurface.IJet => {
      assert.ok(l >= 0 && l <= 1, `outside the bracket at ${l}`);
      return {
        ...line(l),
        p: [l + 2 * l * l * (3 - 2 * l), 0, 0],
        u: [1 + 12 * l * (1 - l), 0, 0],
        uu: [12 - 24 * l, 0, 0],
      };
    };
    const offset: number | null = solidRailSolveOffset(
      rail, [1, 0], [0, 0, 0], 1, 40, 1e-12,
    );
    assert.ok(offset !== null);
    assert.ok(Math.abs(rail(offset).p[0] - 1) < 1e-12);
  });

  test("publishes the checked refinement at the last step and retains its valid predecessor on failure", () => {
    // x = 2l reaches width 2 exactly at l = 1. Its next binary64
    // neighbour is admissible but would produce different seam bytes.
    const start: number = 1 + Number.EPSILON;
    const solve = (candidate: IAutoMovieSolidSurface.IJet | null): number | null =>
      solidRailSolveOffset(
        (l) => l === 1 ? candidate : line(l),
        [1, 0], [0, 0, 0], 2, 1, 1e-12, 2 * start,
      );
    const exact = line(1);
    assert.equal(solve(exact), 1);
    // A failed optional probe cannot invalidate the already verified
    // forward solution. Never publish that failed probe.
    assert.equal(solve(null), start);
    for (const x of [0, Number.NaN, Infinity, 3])
      assert.equal(solve({ ...exact, p: [x, 0, 0] }), start);
    for (const rate of [0, -1, Number.NaN, Infinity])
      assert.equal(solve({ ...exact, u: [rate, 0, 0] }), start);
  });

  test("checks the last Newton correction before replacing a valid station", () => {
    // Both increasing charts end at 1 + 1/64. The shallow end speeds
    // propose l=1/2 (too short) and l=-1 (outside the forward bracket).
    for (const q of [1, 1 + 3 / 128]) {
      const rail = (l: number): IAutoMovieSolidSurface.IJet => {
        assert.ok(l >= 0 && l <= 1);
        return {
          ...line(l),
          p: [l + l * l * (1 / 64 + q * (1 - l)), 0, 0],
          u: [1 + l / 32 + q * l * (2 - 3 * l), 0, 0],
          uu: [1 / 32 + q * (2 - 6 * l), 0, 0],
        };
      };
      assert.equal(solidRailSolveOffset(rail, [1, 0], [0, 0, 0], 1, 1, 1 / 64), 1);
    }
  });

  test("solves the chart distance whose chord reaches the width", () => {
    // A chord w on the unit circle subtends 2 asin(w / 2).
    const l = solidRailSolveOffset(circle, [1, 0], [1, 0, 0], 1, 40, 1e-12);
    assert(l !== null && Math.abs(l - Math.PI / 3) < 1e-12);
    // On the line the chord grows at speed 2.
    const x = solidRailSolveOffset(line, [1, 0], [0, 0, 0], 3, 40, 1e-12);
    assert(x !== null && Math.abs(x - 1.5) < 1e-15);
    // A start guess beyond the answer still converges.
    const late = solidRailSolveOffset(circle, [1, 0], [1, 0, 0], 1, 40, 1e-12, 1.5);
    assert(late !== null && Math.abs(late - Math.PI / 3) < 1e-12);
  });

  test("refuses no width, a lost jet, a receding chord and too few steps", () => {
    assert.equal(solidRailSolveOffset(line, [1, 0], [0, 0, 0], 0, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset((): null => null, [1, 0], [0, 0, 0], 1, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset((l: number) => (l > 1 ? null : line(l)), [1, 0], [0, 0, 0], 3, 40, 1e-12), null);
    // From x = 10 the line first walks toward the origin: the chord shrinks.
    assert.equal(solidRailSolveOffset(line, [1, 0], [10, 0, 0], 1, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset(circle, [1, 0], [1, 0, 0], 1, 0, 1e-12), null);
    // A chart direction square to the walk never lengthens the chord.
    assert.equal(solidRailSolveOffset(line, [0, 1], [0, 0, 0], 1, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset(line, [0, 0], [0, 0, 0], 1, 40, 1e-12), null);
  });
});
