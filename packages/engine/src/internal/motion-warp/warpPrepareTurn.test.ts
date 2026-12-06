import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpPrepareTurn } from "./warpPrepareTurn";

function quintic(u: number): number {
  return 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
}

describe("warpPrepareTurn", () => {
  test("holds 0 before the start and 1 after the window", () => {
    const turn = warpPrepareTurn(1, 3, 1);
    assert.equal(turn(0), 0);
    assert.equal(turn(1), 0);
    assert.equal(turn(3), 1);
    assert.equal(turn(5), 1);
  });
  test("follows the minimum-jerk quintic of the window share", () => {
    const turn = warpPrepareTurn(1, 3, 1);
    assert.equal(turn(2), 0.5);
    assert.ok(Math.abs(turn(1.5) - quintic(0.25)) < 1e-15);
  });
  test("a rate above one finishes early", () => {
    const turn = warpPrepareTurn(0, 4, 2);
    assert.equal(turn(2), 1);
    assert.ok(Math.abs(turn(1) - 0.5) < 1e-15);
  });
});
