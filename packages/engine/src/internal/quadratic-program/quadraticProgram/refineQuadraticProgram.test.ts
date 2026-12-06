import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refineQuadraticProgram } from "./refineQuadraticProgram";

describe("refineQuadraticProgram", () => {
  // min x^2 - 4 x subject to x <= 1: x = 1 with -4 + 2 x + y = 0, so y = 2.
  const input = {
    diagonal: [2],
    linear: [-4],
    rows: [{ indices: [0], weights: [1], lower: null, upper: 1 }],
  };
  const native = (status: number, primal: number[], dual: number[]) => ({
    status,
    iterations: 7,
    primalResidual: 0,
    dualResidual: 0,
    objective: -3,
    dualObjective: -3,
    primal,
    dual,
    maximumViolation: 0,
    stationarityResidual: 0,
  });
  const options = { tolerance: 1e-9, maximumRefinements: 10 };

  test("returns an already admitted Solved result without polishing", () => {
    const result = refineQuadraticProgram(input, native(1, [1], [2]), options);
    assert.deepEqual(result.primal, [1]);
    assert.deepEqual(result.dual, [2]);
    assert.equal(result.status, 1);
    assert.equal(result.refinements, 0);
    assert.equal(result.polishing, undefined);
    assert.deepEqual(result.rowGroups, [[0]]);
    assert.equal(result.nativeCalls[0]!.primal, undefined);
  });

  test("corrects the dual of a feasible complementary primal", () => {
    // y = 3/2 leaves stationarity -4 + 2 + 3/2 = -1/2; the primal stays.
    const result = refineQuadraticProgram(input, native(1, [1], [1.5]), options);
    assert.ok(result.polishing !== undefined);
    assert.equal(result.polishing.accepted, true);
    assert.equal(result.polishing.method, "fixed-primal-dual");
    assert.deepEqual(result.primal, [1]);
    assert.ok(Math.abs(result.dual[0]! - 2) <= 1e-9);
    assert.ok(result.stationarityResidual <= 1e-9);
    assert.ok(result.refinements > 0);
  });

  test("never promotes a result that is not Solved", () => {
    const result = refineQuadraticProgram(input, native(4, [1], [1.5]), options);
    assert.equal(result.status, 4);
    assert.deepEqual(result.dual, [1.5]);
    assert.equal(result.polishing, undefined);
    // A non-Solved native call keeps copies of its values.
    assert.deepEqual(result.nativeCalls[0]!.dual, [1.5]);
  });

  test("keeps the native values under a zero budget", () => {
    const result = refineQuadraticProgram(
      input,
      native(1, [1], [1.5]),
      { tolerance: 1e-9, maximumRefinements: 0 },
    );
    assert.deepEqual(result.dual, [1.5]);
    assert.ok(Math.abs(result.stationarityResidual - 0.5) <= 1e-15);
  });

  test("rejects incomplete values or a negative budget", () => {
    assert.throws(
      () => refineQuadraticProgram(input, native(1, [1], []), options),
      /explicit work budget/,
    );
    assert.throws(
      () =>
        refineQuadraticProgram(input, native(1, [1], [2]), {
          tolerance: 1e-9,
          maximumRefinements: -1,
        }),
      /explicit work budget/,
    );
  });
});
