import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { boundConvexSeparation } from "./boundConvexSeparation";

/*
 * A certified bound never exceeds the exact gap and, when the target asks for
 * no more than it, loses at most a relative 1e-12.
 */
function decided(label: string, low: number, exact: number): void {
  assert.ok(low <= exact && low > exact * (1 - 1e-12), `${label}: ${low}`);
}

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const TRIANGLE: IAutoMovieVector3[] = [v(0, 0, 0), v(2, 0, 0), v(0, 2, 0)];
const LIFTED: IAutoMovieVector3[] = [v(0, 0, 1), v(2, 0, 1), v(0, 2, 1)];

describe("boundConvexSeparation", () => {
  test("certifies parallel faces one apart, translated, Float32-rounded and against a reachable target", () => {
    decided("parallel", boundConvexSeparation(TRIANGLE, LIFTED), 1);
    decided("sufficient target", boundConvexSeparation(TRIANGLE, LIFTED, 0.5), 1);
    const shift = (p: IAutoMovieVector3): IAutoMovieVector3 => v(p.x + 16, p.y - 8, p.z + 32);
    decided("translated", boundConvexSeparation(TRIANGLE.map(shift), LIFTED.map(shift)), 1);
    decided("Float32", boundConvexSeparation(TRIANGLE, LIFTED.map((p) => v(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z)))), 1);
    // A zero target asks for no proof, so any certified value up to the gap stands.
    assert.ok(boundConvexSeparation(TRIANGLE, LIFTED, 0) <= 1);
  });

  test("certifies crossed segments at every scale and in either order, reporting its work", () => {
    for (const s of [1e-6, 1, 1e6]) {
      const first: IAutoMovieVector3[] = [v(-5 * s, 0, 0), v(5 * s, 0, 0)];
      const second: IAutoMovieVector3[] = [v(0, -5 * s, s), v(0, 5 * s, s)];
      decided(`segments ${s}`, boundConvexSeparation(first, second), s);
      decided(`reversed ${s}`, boundConvexSeparation([...second].reverse(), [...first].reverse()), s);
    }
    let work: number = 0;
    decided(
      "counted",
      boundConvexSeparation([v(-5e-6, 0, 0), v(5e-6, 0, 0)], [v(0, -5e-6, 1e-6), v(0, 5e-6, 1e-6)], 0.5e-6, (): void => {
        ++work;
      }),
      1e-6,
    );
    assert.ok(work >= 3, `work ${work}`);
  });

  test("bounds touching, shared and piercing features by exactly zero", () => {
    for (const other of [TRIANGLE, [v(0, 0, 0)], [v(0.5, 0.5, -1), v(0.5, 0.5, 1), v(2, 2, 1)]])
      assert.equal(boundConvexSeparation(TRIANGLE, other), 0, JSON.stringify(other));
    const cube: IAutoMovieVector3[] = [-1, 1].flatMap((x: number) => [-1, 1].flatMap((y: number) => [-1, 1].map((z: number) => v(x, y, z))));
    assert.equal(boundConvexSeparation(cube, [v(0, 0, 0)]), 0);
    decided("face gap", boundConvexSeparation(cube, [v(0, 0, 3)]), 2);
  });

  test("certifies points, a collapsed triangle and coplanar features side by side", () => {
    decided("points", boundConvexSeparation([v(0, 0, 0)], [v(3, 4, 0)]), 5);
    decided("collapsed", boundConvexSeparation([v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)], [v(1, 0, 0)]), 1);
    decided("coplanar apart", boundConvexSeparation(TRIANGLE, TRIANGLE.map((p) => v(p.x + 3, p.y, p.z))), 1);
  });

  test("refuses an empty feature, a negative target and a face whose differences overflow", () => {
    const M: number = Number.MAX_VALUE;
    assert.throws(() => boundConvexSeparation([], [p(1)]), /nonempty vertex runs/);
    assert.throws(() => boundConvexSeparation([p(0)], [p(1)], -1), /nonnegative/);
    assert.throws(() => boundConvexSeparation([p(-M), p(M), p(0, 1)], [p(0)]), /face differences/);
  });
});

function p(x: number, y: number = 0): IAutoMovieVector3 {
  return { x, y, z: 0 };
}
