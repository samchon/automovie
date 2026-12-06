import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmSiteStepFeasible } from "./prepareHumanArmSiteStepFeasible";

type Box = Parameters<ReturnType<typeof prepareHumanArmSiteStepFeasible>>[1];

/**
 * The form -x0 + 0.5 x1 on x0 ∈ [0, 3], x1 ∈ [-2, 2] ranges over [-4, 1]: its
 * low end takes x0's upper and x1's lower endpoint, its high end the others.
 */
const BOX: Box = [
  { l: 0, u: 3 },
  { l: -2, u: 2 },
];

/** A site row of the form between two bounds. */
function row(l: number, u: number = l): IAutoMovieMotionHumanQuadraticProgram.IRow {
  return { key: "site", index: [0, 1], coef: [-1, 0.5], l, u };
}

describe("prepareHumanArmSiteStepFeasible", () => {
  test("admits an equality at either extremum of the form and refuses one past it", () => {
    const feasible = prepareHumanArmSiteStepFeasible(0);
    assert.deepEqual(
      [-4, 1, -4.5, 1.5].map((value: number) => feasible(row(value), BOX)),
      [true, true, false, false],
    );
  });

  test("allows the Cartesian residual past either end", () => {
    const feasible = prepareHumanArmSiteStepFeasible(0.5);
    assert.deepEqual(
      [-4.5, 1.5, -4.6, 1.6].map((value: number) => feasible(row(value), BOX)),
      [true, true, false, false],
    );
  });

  test("admits a range that overlaps the form's and refuses one beside it", () => {
    const feasible = prepareHumanArmSiteStepFeasible(0);
    assert.ok(feasible(row(0.5, 5), BOX));
    assert.ok(!feasible(row(2, 5), BOX));
    assert.ok(!feasible(row(-9, -5), BOX));
  });

  test("reads each coefficient's variable by its index into the box", () => {
    const feasible = prepareHumanArmSiteStepFeasible(0);
    // The same form with its variables listed the other way round.
    const swapped: IAutoMovieMotionHumanQuadraticProgram.IRow = {
      key: "site",
      index: [1, 0],
      coef: [0.5, -1],
      l: -4,
      u: -4,
    };
    assert.ok(feasible(swapped, BOX));
    assert.ok(!feasible({ ...swapped, l: -4.5, u: -4.5 }, BOX));
  });
});
