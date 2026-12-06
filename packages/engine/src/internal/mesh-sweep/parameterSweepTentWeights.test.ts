import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parameterSweepTentWeights } from "./parameterSweepTentWeights";

describe("parameterSweepTentWeights", () => {
  test("keeps the sample alone when the cell has no reach", () => {
    assert.deepEqual(parameterSweepTentWeights(0, 0), [[0, 1]]);
  });

  test("weights half-reach offsets by their share of the cell and the centre by one half", () => {
    assert.deepEqual(parameterSweepTentWeights(0.2, 0.2), [
      [-0.1, 0.25],
      [0, 0.5],
      [0.1, 0.25],
    ]);
  });

  test("drops the empty side of a one-sided cell", () => {
    assert.deepEqual(parameterSweepTentWeights(0, 0.4), [
      [0, 0.5],
      [0.2, 0.5],
    ]);
  });

  test("refuses a negative reach and a weight that underflows", () => {
    assert.throws(
      () => parameterSweepTentWeights(-1, 1),
      /parameter sweep cell must be nonnegative/,
    );
    // MIN_VALUE / MAX_VALUE / 2 rounds to zero.
    assert.throws(
      () => parameterSweepTentWeights(Number.MIN_VALUE, Number.MAX_VALUE),
      /parameter sweep cell weight is not representable/,
    );
  });
});
