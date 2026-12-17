import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import { solveHumanPathStages } from "./solveHumanPathStages";

describe("solveHumanPathStages", () => {
  test("maps velocity limits to squared path-rate bounds x = sd^2 and computes stage step sizes", () => {
    const problem: IHumanPathParameterizationProblem = {
      path: {
        gridpoints: [0, 0.5, 1.25],
        first: [[2], [2], [2]],
        second: [[0], [0], [0]],
      },
      velocities: [
        {
          first: [[2], [-2], [2]],
          lower: [[-2], [-6], [2]],
          upper: [[6], [-2], [8]],
        },
      ],
      accelerations: [
        {
          lower: [-4],
          upper: [4],
        },
      ],
      start: 0,
      end: 0,
    };

    const stages = solveHumanPathStages(problem);
    assert.equal(stages.length, 3);
    assert.equal(stages[0]!.delta, 0.5);
    assert.equal(stages[1]!.delta, 0.75);
    assert.equal(stages[2]!.delta, undefined);

    // Grid 0: 2 * sd in [-2, 6] => sd in [-1, 3] => x in [0, 9].
    assert.equal(stages[0]!.low[1], 0);
    assert.ok(Math.abs(stages[0]!.high[1] - 9) <= 1e-12);
    // Grid 1: -2 * sd in [-6, -2] => sd in [1, 3] => x in [1, 9].
    assert.ok(Math.abs(stages[1]!.low[1] - 1) <= 1e-12);
    assert.ok(Math.abs(stages[1]!.high[1] - 9) <= 1e-12);
    // Grid 2: 2 * sd in [2, 8] => sd in [1, 4] => x in [1, 16].
    assert.ok(Math.abs(stages[2]!.low[1] - 1) <= 1e-12);
    assert.ok(Math.abs(stages[2]!.high[1] - 16) <= 1e-12);
  });

  test("throws on non-increasing gridpoints and infeasible zero-derivative velocity boxes", () => {
    assert.throws(
      () =>
        solveHumanPathStages({
          path: { gridpoints: [0, 0.5, 0.5], first: [[1], [1], [1]], second: [[0], [0], [0]] },
          velocities: [],
          accelerations: [],
          start: 0,
          end: 0,
        }),
      /Invalid times/u,
    );
    assert.throws(
      () =>
        solveHumanPathStages({
          path: { gridpoints: [0, 1], first: [[1], [1]], second: [[0], [0]] },
          velocities: [{ first: [[0], [1]], lower: [[1], [0]], upper: [[2], [2]] }],
          accelerations: [],
          start: 0,
          end: 0,
        }),
      /BoxConstraint is infeasible/u,
    );
  });
});
