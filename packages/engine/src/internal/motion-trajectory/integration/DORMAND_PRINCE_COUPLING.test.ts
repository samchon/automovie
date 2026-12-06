import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DORMAND_PRINCE_COUPLING } from "./DORMAND_PRINCE_COUPLING";
import { DORMAND_PRINCE_ERROR_WEIGHTS } from "./DORMAND_PRINCE_ERROR_WEIGHTS";
import { DORMAND_PRINCE_NODES } from "./DORMAND_PRINCE_NODES";

// The fifth-order weights are the last coupling row (first same as last).
const WEIGHTS: readonly number[] = [...DORMAND_PRINCE_COUPLING[6]!, 0];
const moment = (weights: readonly number[], power: number): number =>
  weights.reduce((sum, weight, i) => sum + weight * DORMAND_PRINCE_NODES[i]! ** power, 0);

describe("DORMAND_PRINCE_COUPLING", () => {
  test("is lower triangular with each row summing to its node", () => {
    assert.equal(DORMAND_PRINCE_COUPLING.length, DORMAND_PRINCE_NODES.length);
    DORMAND_PRINCE_COUPLING.forEach((row, i) => {
      assert.equal(row.length, i);
      assert.ok(nclose(row.reduce((sum, value) => sum + value, 0), DORMAND_PRINCE_NODES[i]!, 1e-14), `row ${i}`);
    });
  });

  test("weights the fifth-order step to integrate the monomials through t^4 exactly", () => {
    for (let power = 0; power <= 4; ++power)
      assert.ok(nclose(moment(WEIGHTS, power), 1 / (power + 1), 1e-14), `t^${power}`);
  });

  test("weights an error estimate that vanishes on the monomials through t^3", () => {
    assert.equal(DORMAND_PRINCE_ERROR_WEIGHTS.length, WEIGHTS.length);
    for (let power = 0; power <= 3; ++power)
      assert.ok(nclose(moment(DORMAND_PRINCE_ERROR_WEIGHTS, power), 0, 1e-14), `t^${power}`);
    // The embedded fourth-order pair differs, so the estimate is not identically zero.
    assert.ok(Math.abs(moment(DORMAND_PRINCE_ERROR_WEIGHTS, 4)) > 1e-6);
  });
});
