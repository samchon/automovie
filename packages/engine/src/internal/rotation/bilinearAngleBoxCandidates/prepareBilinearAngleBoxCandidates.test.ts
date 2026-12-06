import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBilinearAngleBoxCandidates } from "./prepareBilinearAngleBoxCandidates";

describe("prepareBilinearAngleBoxCandidates", () => {
  test("pairs the clipped reference of a zero matrix in every form", () => {
    const candidates = prepareBilinearAngleBoxCandidates([
      { min: -90, max: 90 },
      { min: -45, max: 45 },
    ]);
    assert.deepEqual(candidates([0, 0, 0, 0], [10, 100]), [[10, 45]]);
    assert.deepEqual(candidates.fromScalars(0, 0, 0, 0, 10, 100), [[10, 45]]);
    assert.deepEqual(candidates.fromScalarsFlat(0, 0, 0, 0, 10, 100), [10, 45]);
  });

  test("passes an unrepresentable box's refusal through the pairing", () => {
    const candidates = prepareBilinearAngleBoxCandidates([
      { min: -1e300, max: 1e300 },
      { min: -45, max: 45 },
    ]);
    assert.equal(candidates([0, 0, 0, 0], [0, 0]), null);
  });

  test("prepares an unordered box but rejects its queries", () => {
    const candidates = prepareBilinearAngleBoxCandidates([
      { min: 10, max: -10 },
      { min: -45, max: 45 },
    ]);
    assert.throws(
      () => candidates.fromScalarsFlat(1, 0, 0, 1, 0, 0),
      /ordered inputs/,
    );
  });
});
