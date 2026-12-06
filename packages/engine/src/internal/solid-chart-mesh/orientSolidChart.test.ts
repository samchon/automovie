import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { orientSolidChart } from "./orientSolidChart";

describe("orientSolidChart", () => {
  test("orients a determinant of minus one after cancellation and binary rescaling", () => {
    const orient = orientSolidChart;
    // N(N-2) - (N-1)^2 = -1 exactly before rescaling.
    const n: number = 2 ** 53 - 1;
    for (const scale of [2 ** -300, 1, 2 ** 300]) {
      const a: AutoMovieVector2Tuple = [0, 0];
      const b: AutoMovieVector2Tuple = [n * scale, (n - 1) * scale];
      const c: AutoMovieVector2Tuple = [(n - 1) * scale, (n - 2) * scale];
      assert.equal(orient(a, b, c), -1);
      assert.equal(orient(b, c, a), -1);
      assert.equal(orient(a, c, b), 1);
      assert.equal(orient(a, [b[1], b[0]], [c[1], c[0]]), 1);
    }
    const point: AutoMovieVector2Tuple = [0, 0];
    const reads: [number, number] = [0, 0];
    for (const index of [0, 1] as const)
      Object.defineProperty(point, index, {
        get(): number {
          reads[index]++;
          return 0;
        },
      });
    assert.equal(orient(point, [n, n - 1], [n - 1, n - 2]), -1);
    assert.deepEqual(reads, [1, 1]);
  });

  test("orients axis, collinear, and extreme triangles by their exact signs", () => {
    const m: number = Number.MIN_VALUE;
    const max: number = Number.MAX_VALUE;
    const cases: [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple, number][] = [
      [[0, 0], [2, 0], [1, 1], 1],
      [[0, 0], [0, 2], [1, 1], -1],
      [[1, 1], [3, 4], [-2, 5], 1],
      [[0, 0], [2, 2], [1, 1], 0],
      [[2, 3], [2, 3], [-1, 5], 0],
      [[0, 0], [m, m], [2 * m, m], -1],
      [[m, m], [3 * m, 2 * m], [2 * m, 3 * m], 1],
      [[-max, -max], [max, max], [0, 1], 1],
      [[-max, -max], [max, max], [0, -1], -1],
    ];
    for (const [a, b, c, sign] of cases)
      assert.equal(orientSolidChart(a, b, c), sign);
  });
});
