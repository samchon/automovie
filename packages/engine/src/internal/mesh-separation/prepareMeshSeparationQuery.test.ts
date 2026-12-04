import type {
  IAutoMovieMeshQueryBudget,
  IAutoMovieMeshSeparationQuery,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { prepareMeshSeparationQuery } from "./prepareMeshSeparationQuery";

describe("mesh separation snapshots", () => {
  test("retains owned connectivity and rebuilds the ordered witness after deformation", () => {
    const indices: number[] = [];
    const first: number[] = [];
    const second: number[] = [];
    for (let i: number = 0; i < 13; ++i) {
      const y: number = ((7 * i + 4) % 13) / 2;
      const z: number = ((5 * i + 3) % 13) / 2;
      // Alternating columns force an X split, then a Y or Z split within
      // each column. The minimum Y is triangle 10 and the minimum Z is 5.
      indices.push(2 * i, 2 * i, 2 * i, 2 * i + 1, 2 * i + 1, 2 * i + 1);
      first.push(0, y, 0, 10, 0, z);
      second.push(10, y, 0, 0, 0, z);
    }
    const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const representation of ["source", "float32"] as const) {
      const mutableIndices: number[] = indices.slice();
      const mutableFirst: number[] = first.slice();
      const snapshot = prepareMeshSeparationQuery(
        26,
        mutableIndices,
        representation,
      );
      mutableIndices.fill(0);
      const original: IAutoMovieMeshSeparationQuery = snapshot(mutableFirst);
      const moved: IAutoMovieMeshSeparationQuery = snapshot(second);
      mutableFirst.fill(100);
      const checks: [IAutoMovieMeshSeparationQuery, number][] = [
        [moved, 5], [original, 10], [moved, 5],
      ];
      for (const [query, witness] of checks) {
        const budget: IAutoMovieMeshQueryBudget = { remaining: 12 };
        assert.deepEqual(
          query.separated([point], { clearance: 15, budget }),
          { certified: false, witness },
        );
        assert.equal(budget.remaining, 0);
        assert.throws(
          () => query.separated([point], { clearance: 15, budget: { remaining: 11 } }),
          /exhausted its shared geometry budget/,
        );
      }
    }
  });

  test("refuses an unbound vertex or a snapshot with different cardinality", () => {
    assert.throws(
      () => prepareMeshSeparationQuery(1, [0, 0, 1]),
      /indexes a vertex the mesh does not carry/,
    );
    const snapshot = prepareMeshSeparationQuery(1, [0, 0, 0]);
    assert.throws(() => snapshot([0, 0, 0, 0, 0, 0]), /bound number of positions/);
  });
});
