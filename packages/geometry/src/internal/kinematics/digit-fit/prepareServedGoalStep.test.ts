import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareIncrementalLdl } from "../../dense-linear-algebra/prepareIncrementalLdl";
import type { IServedGoalStep } from "./IServedGoalStep";
import { prepareServedGoalStep } from "./prepareServedGoalStep";

/** A goal at (-r0, -r1, -r2) in the identity metric. */
function prepare(
  residual: readonly number[],
  primary: readonly (readonly number[])[],
  inequalityRows: readonly (readonly number[])[],
  inequalities: readonly number[],
): IServedGoalStep {
  const axes = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const step = prepareServedGoalStep({
    goal: axes,
    residual,
    gram: axes.map((row) => [...row]),
    damping: [1e-12, 1e-12, 1e-12],
    primary,
    primaryGram: axes.map((_, i) =>
      axes.map((__, j) => primary.reduce((sum, row) => sum + row[i]! * row[j]!, 0)),
    ),
    primaryDamping: [1e-12, 1e-12, 1e-12],
    primaryLower: new Float64Array(9),
    inequalityRows,
    inequalities,
    free: [0, 1, 2],
    lower: new Float64Array(9),
    ldl: prepareIncrementalLdl({ maxDimension: 3, maxActive: 8 }),
  });
  assert.ok(step !== null);
  return step;
}

function near(actual: readonly number[] | null, expected: readonly number[]): void {
  assert.ok(actual !== null);
  for (const [i, value] of expected.entries())
    assert.ok(Math.abs(actual[i]! - value) <= 1e-9, `${actual} is not ${expected}`);
}

describe("prepareServedGoalStep", () => {
  test("lowers the goal without moving the primary or crossing a row", () => {
    // Goal (2, 4, 6), x2 held and x0 + x1 <= 4: the nearest point is (1, 3, 0).
    const own = prepare([-2, -4, -6], [[0, 0, 1]], [[1, 1, 0]], [-4]);
    near(own.step(), [1, 3, 0]);
  });

  test("leaves a row it does not need", () => {
    near(prepare([-2, -4, -6], [], [[1, 1, 0]], [-10]).step(), [2, 4, 6]);
  });

  test("stays when the held level takes every direction", () => {
    const rows = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 1, 1],
    ];
    near(prepare([-2, -4, -6], rows, [[1, 1, 0]], [-4]).step(), [0, 0, 0]);
  });

  test("restores a trial by the least correction", () => {
    const own = prepare([0, 0, 0], [[0, 0, 2]], [[1, 1, 0]], [-1]);
    // The held level stays while its residual is within tolerance.
    near(own.restore(null, [0.2]), [-0.1, -0.1, 0]);
    // Otherwise it returns too.
    near(own.restore([0.4], [0.2]), [-0.1, -0.1, -0.2]);
    near(own.restore(null, [-0.2]), [0, 0, 0]);
  });

  test("undoes only the part of a primary change its rows can turn", () => {
    // Both rows read x2, so [0.2, 0.4] leaves its mean behind.
    const rows = [
      [0, 0, 1],
      [0, 0, 1],
    ];
    const own = prepare([0, 0, 0], rows, [[1, 1, 0]], [-1]);
    near(own.restore([0.2, 0.4], [-1]), [0, 0, -0.3]);
  });

  test("tells rows that conflict", () => {
    const own = prepare(
      [0, 0, 0],
      [],
      [
        [1, 0, 0],
        [-1, 0, 0],
      ],
      [0, 0],
    );
    assert.equal(own.restore(null, [1, 1]), null);
  });
});
