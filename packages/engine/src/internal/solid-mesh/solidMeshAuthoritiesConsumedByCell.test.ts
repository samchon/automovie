import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshAuthoritiesConsumedByCell as consumed } from "./solidMeshAuthoritiesConsumedByCell";

// The unit cell u in [0, 1], v in [0, 1].
const U: [number, number] = [0, 1];
const V: [number, number] = [0, 1];

describe("solidMeshAuthoritiesConsumedByCell", (): void => {
  test("a whole cell side is consumed in either direction", (): void => {
    assert.equal(consumed([0, 0], [0, 1], U, V), true);
    assert.equal(consumed([1, 1], [1, 0], U, V), true);
    assert.equal(consumed([0, 1], [1, 1], U, V), true);
    assert.equal(consumed([1, 0], [0, 0], U, V), true);
  });

  test("a segment touching the cell only at a corner is consumed", (): void => {
    assert.equal(consumed([1, 1], [2, 2], U, V), true);
    assert.equal(consumed([-1, 0], [0, 0], U, V), true);
  });

  test("partial sides, interior chords and outside segments are not", (): void => {
    assert.equal(consumed([0, 0], [0, 0.5], U, V), false);
    assert.equal(consumed([0, 0], [1, 1], U, V), false);
    assert.equal(consumed([0.5, 0], [0.5, 1], U, V), false);
    assert.equal(consumed([2, 0], [2, 1], U, V), false);
    assert.equal(consumed([-1, 0.5], [0, 0.5], U, V), false);
  });
});
