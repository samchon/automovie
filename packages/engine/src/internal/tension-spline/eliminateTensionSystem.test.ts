import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { eliminateTensionSystem } from "./eliminateTensionSystem";

describe("eliminateTensionSystem", () => {
  // [2 1 0; 1 2 1; 0 1 2] (1, 2, 3) = (4, 8, 8), laid out for n = 3: the
  // sub-diagonal from 0, diagonal from 3, super-diagonal from 6, right side
  // from 9 and elimination work from 12 and 15.
  function rows(): number[] {
    return [0, 1, 1, 2, 2, 2, 1, 1, 0, 4, 8, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  test("solves a tridiagonal system into the output at an offset", () => {
    const out: number[] = [7, 0, 0, 0, 7];
    eliminateTensionSystem(3, 3, 9, rows(), out, 1);
    assert.equal(out[0], 7);
    assert.equal(out[4], 7);
    for (const [index, expected] of [1, 2, 3].entries())
      assert.ok(Math.abs(out[1 + index]! - expected) <= 1e-15);
  });

  test("solves into its own scratch past the elimination work", () => {
    const scratch: number[] = rows();
    eliminateTensionSystem(3, 3, 9, scratch, scratch, 18);
    for (const [index, expected] of [1, 2, 3].entries())
      assert.ok(Math.abs(scratch[18 + index]! - expected) <= 1e-15);
  });

  test("solves a leading sub-block when fewer rows than n are used", () => {
    // The first two rows alone: [2 1; 1 2] x = (4, 8) has x = (0, 4).
    const out: number[] = [0, 0];
    const scratch: number[] = rows();
    eliminateTensionSystem(2, 3, 9, scratch, out, 0);
    assert.ok(Math.abs(out[0]!) <= 1e-15);
    assert.ok(Math.abs(out[1]! - 4) <= 1e-15);
  });

  test("writes nothing for an empty system", () => {
    const out: number[] = [7];
    const scratch: number[] = rows();
    eliminateTensionSystem(0, 3, 9, scratch, out, 0);
    assert.deepEqual(out, [7]);
    assert.deepEqual(scratch, rows());
  });
});
