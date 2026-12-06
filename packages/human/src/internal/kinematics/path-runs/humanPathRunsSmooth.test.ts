import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";
import { humanPathRunsSmooth } from "./humanPathRunsSmooth";

describe("humanPathRunsSmooth", () => {
  test("blends a smooth turn while landing on the prescribed joint station", () => {
    const read = humanPathRunsSmooth([0, 10, 20], [0, 10, 30], [2]);
    // The two run speeds sum to three. The 5/16-mm blend weight on
    // either side makes their difference 10 / (10 - 2 * 5/16) = 16/15.
    near(read.jet(8), [116 / 15, 29 / 30, 0]);
    near(read.jet(10), [10, 1.5, 0.5]);
    near(read.jet(12), [206 / 15, 61 / 30, 0]);
    near(read.jet(20), [30, 61 / 30, 0]);
  });

  test("returns the shared identity for equal runs", () => {
    assert.strictEqual(humanPathRunsSmooth([0, 1, 2], [0, 1, 2], [0.5]), humanPathRunsIdentity);
  });

  test("refuses overlapping windows and a solved ratio that is not positive", () => {
    assert.throws(() => humanPathRunsSmooth([0, 10, 20], [0, 10, 30], [11]), /windows overlap/);
    assert.throws(() => humanPathRunsSmooth([0, 10, 20], [0, 0.01, 30], [2]), /solved ratio is not positive/);
    assert.throws(() => humanPathRunsSmooth([0, 10, 20], [0, 10, 30], [-1]), /nonnegative/);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of expected.entries())
    assert.ok(Math.abs((actual[index] ?? NaN) - value) <= 1e-10, `${actual} differs from ${expected}`);
}
