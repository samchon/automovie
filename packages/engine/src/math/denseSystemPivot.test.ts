import { AutoMovieEngineMath as MathEngine } from "@automovie/engine";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("pivots and solves a four-row linear system and rejects dependent rows", () => {
  const rows = [[0, 1, 2, 0], [3, 0, 1, 2], [1, 1, 1, 1], [2, -1, 0, 4]];
  const solution = MathEngine.solveLinearSystem(rows, [4, 7, 2.5, 6]);
  assert.ok(solution);
  assert.equal(solution.length, 4);
  solution.forEach((value, index) =>
    assert.ok(Math.abs(value - [1, -2, 3, 0.5][index]!) <= 1e-12),
  );
  assert.equal(MathEngine.solveLinearSystem(
    [[1, 2, 3, 4], [2, 4, 6, 8], [0, 1, 0, 0], [0, 0, 1, 0]], [1, 2, 3, 4],
  ), null);
});
