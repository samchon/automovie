import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readQuadraticRefinementComplementarity } from "./readQuadraticRefinementComplementarity";

describe("readQuadraticRefinementComplementarity", () => {
  const row = { indices: [0], weights: [1], lower: 1, upper: 3 };

  test("measures against the endpoint the multiplier's sign selects", () => {
    assert.equal(readQuadraticRefinementComplementarity(row, 2.5, 2), 1);
    assert.equal(readQuadraticRefinementComplementarity(row, 1.5, -2), 1);
  });

  test("uses the multiplier alone toward an unbounded endpoint", () => {
    assert.equal(readQuadraticRefinementComplementarity({ ...row, upper: null }, 2, 2), 2);
    assert.equal(readQuadraticRefinementComplementarity({ ...row, lower: null }, 2, -3), 3);
  });

  test("ignores an equality row", () => {
    assert.equal(readQuadraticRefinementComplementarity({ ...row, upper: 1 }, 5, 7), 0);
  });
});
