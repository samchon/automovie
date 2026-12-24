import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionLevel } from "@automovie/interface";

import { subdivisionBendingRows } from "./subdivisionBendingRows";

const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-15, `${actual} != ${expected}`);

/** A 3 x 3 vertex grid of four unit quads; vertex 4 is the interior one. */
const grid = (height: number): IAutoMovieSubdivisionLevel =>
  admitSubdivisionCage({
    positions: Array.from({ length: 9 }, (_, i: number): number[] => [i % 3, Math.floor(i / 3), i === 4 ? height : 0]).flat(),
    faces: [
      [0, 1, 4, 3],
      [1, 2, 5, 4],
      [3, 4, 7, 6],
      [4, 5, 8, 7],
    ],
  });

describe("subdivisionBendingRows", () => {
  test("normalises the unit square's cotangent Laplacian by its lumped vertex areas", () => {
    // Triangles (0,1,2) and (0,2,3) of the unit square: the 45 degree corners give the
    // outer edges cot / 2 = 1/2 and the 90 degree corners give the diagonal 0, so each
    // row is [1 on itself, -1/2 per outer edge]. Lumped masses: 1/3 at 0 and 2, 1/6 at
    // 1 and 3. scale = (4.5 + 9 + 4.5 + 9) / 4 = 6.75; divisor = sqrt(mass * 6.75).
    const square: IAutoMovieSubdivisionLevel = admitSubdivisionCage({
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      faces: [[0, 1, 2, 3]],
    });
    const rows: Map<number, number>[] = subdivisionBendingRows(square);
    assert.equal(rows.length, 4);
    near(rows[0]!.get(0)!, 2 / 3);
    near(rows[0]!.get(1)!, -1 / 3);
    near(rows[0]!.get(3)!, -1 / 3);
    near(rows[0]!.get(2)!, 0);
    near(rows[1]!.get(1)!, Math.sqrt(8 / 9));
    near(rows[1]!.get(0)!, -Math.sqrt(2) / 3);
    near(rows[1]!.get(2)!, -Math.sqrt(2) / 3);
    assert.equal(rows[1]!.has(3), false);
  });

  test("sums each row to zero, scales the squares to the vertex count and annihilates a plane", () => {
    const level: IAutoMovieSubdivisionLevel = grid(0);
    const rows: Map<number, number>[] = subdivisionBendingRows(level);
    let squared: number = 0;
    for (const row of rows) {
      let sum: number = 0;
      for (const value of row.values()) {
        sum += value;
        squared += value * value;
      }
      assert.ok(Math.abs(sum) <= 1e-12, `row sum ${sum}`);
    }
    // Every row is divided by sqrt(mass * scale), scale = sum(w^2 / mass) / count.
    assert.ok(Math.abs(squared - 9) <= 1e-12, `squares ${squared}`);
    // The interior row reproduces the linear fields x and y.
    for (const axis of [0, 1]) {
      let residual: number = 0;
      for (const [index, weight] of rows[4]!) residual += weight * level.positions[3 * index + axis]!;
      assert.ok(Math.abs(residual) <= 1e-12, `axis ${axis} residual ${residual}`);
    }
  });

  test("leaves out a triangle of zero area, and a vertex that has no other", () => {
    const level: IAutoMovieSubdivisionLevel = grid(0);
    const collapsed: number[] = level.positions.slice();
    collapsed.splice(3, 3, 0, 0, 0);
    const rows: Map<number, number>[] = subdivisionBendingRows({ ...level, positions: collapsed });
    assert.ok(rows.every((row) => [...row.values()].every((weight) => Number.isFinite(weight))));
    assert.ok(rows.every((row) => row.size > 0));
    const point: Map<number, number>[] =
      subdivisionBendingRows({ ...level, positions: new Array<number>(27).fill(1) });
    assert.ok(point.every((row) => row.size === 0));
  });
});
