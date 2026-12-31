import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { integrateConicSpeed } from "./integrateConicSpeed";

const WITHIN: number = 1e-10;

/** Room for the rounding of lengths near one. */
const ROUNDING: number = 1e-12;

const at = (x: number, y: number): IAutoMovieVector2 => ({ x, y });

describe("integrateConicSpeed", () => {
  test("measures circular arcs up to 160 degrees by their angle, from either end", () => {
    for (const half of [0.1, 0.7, 1.4]) {
      const points: [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2] = [
        at(Math.cos(half), -Math.sin(half)),
        at(1 / Math.cos(half), 0),
        at(Math.cos(half), Math.sin(half)),
      ];
      const [p0, p1, p2] = points;
      for (const [from, to] of [[p0, p2], [p2, p0]] as const) {
        const length: number = integrateConicSpeed(from, p1, to, Math.cos(half), WITHIN);
        assert.ok(Math.abs(length - 2 * half) <= WITHIN + ROUNDING, `half angle ${half}: ${length}`);
      }
    }
  });

  test("measures a parabola by its closed form", () => {
    // The velocity 2 (1 - t, t) has the length integral 1 + asinh(1) / sqrt(2).
    const expected: number = 1 + Math.log(1 + Math.SQRT2) / Math.SQRT2;
    const length: number = integrateConicSpeed(at(0, 0), at(1, 0), at(1, 1), 1, WITHIN);
    assert.ok(Math.abs(length - expected) <= WITHIN + ROUNDING, `${length}`);
  });

  test("keeps the length between two polygons for weights from 1e-6 to 1e12", () => {
    // The control triangle has two legs of length one. The middle of the curve is (m, m) with
    // m = 1 / (2 + 2w). The curve is convex, so it is longer than its two chords through the
    // middle and shorter than the polygon that its tangent at the middle cuts from the legs.
    for (const weight of [1e-6, 1e-3, 1, 1e3, 1e6, 1e12]) {
      const m: number = 1 / (2 + 2 * weight);
      const least: number = 2 * Math.hypot(1 - m, m);
      const most: number = (2 * weight + Math.SQRT2) / (1 + weight);
      const length: number = integrateConicSpeed(at(1, 0), at(0, 0), at(0, 1), weight, WITHIN);
      assert.ok(length >= least - WITHIN - ROUNDING, `weight ${weight}: ${length} below ${least}`);
      assert.ok(length <= most + WITHIN + ROUNDING, `weight ${weight}: ${length} above ${most}`);
    }
  });

  test("counts both ways of a curve that turns back on its line", () => {
    // x = 4t - 3t² rises to 4/3 at t = 2/3 and returns to 1. The speed vanishes at the turn.
    for (const [from, to, control] of [[0, 1, 2], [1, 0, 2]] as const) {
      const length: number = integrateConicSpeed(at(from, 0), at(control, 0), at(to, 0), 1, WITHIN);
      const expected: number = 5 / 3;
      assert.ok(Math.abs(length - expected) <= WITHIN + ROUNDING, `from ${from}: ${length}`);
    }
  });

  test("ends without an error budget where the control lies on an end", () => {
    // The curve is t² along x, so its speed vanishes at the start.
    let length: number = 0;
    const roots: number = countRoots(() => {
      length = integrateConicSpeed(at(0, 0), at(0, 0), at(1, 0), 1, 0);
    });
    assert.ok(Math.abs(length - 1) <= ROUNDING, `${length}`);
    // About 28 octaves reach the rounding of the length, with about ten measured parts each and
    // eight roots for a part. A target that follows the part alone goes on for more than 500
    // octaves, until the square of the parameter vanishes, and takes at least 40000 roots.
    assert.ok(roots <= 10_000, `${roots} square roots`);
  });

  test("takes less work for a wider error budget and still keeps it", () => {
    const measure = (within: number): number => {
      let length: number = 0;
      const roots: number = countRoots(() => {
        length = integrateConicSpeed(at(0, 0), at(1, 0), at(1, 1), 1, within);
      });
      assert.ok(Math.abs(length - 1 - Math.log(1 + Math.SQRT2) / Math.SQRT2) <= within + ROUNDING);
      return roots;
    };
    assert.ok(measure(1e-2) < measure(1e-12));
  });

  test("tells a curve in one place and one whose controls overflow", () => {
    assert.equal(integrateConicSpeed(at(3, 4), at(3, 4), at(3, 4), 2, WITHIN), 0);
    assert.equal(integrateConicSpeed(at(-1.5e308, 0), at(0, 1), at(1.5e308, 0), 1, WITHIN), Infinity);
  });
});

/** Count the square roots that some work takes. */
function countRoots(work: () => void): number {
  const sqrt = Math.sqrt;
  let roots: number = 0;
  try {
    Math.sqrt = (x: number): number => {
      ++roots;
      return sqrt(x);
    };
    work();
  } finally {
    Math.sqrt = sqrt;
  }
  return roots;
}
