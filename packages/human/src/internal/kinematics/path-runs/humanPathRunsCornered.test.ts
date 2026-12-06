import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsCornered } from "./humanPathRunsCornered";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";

describe("humanPathRunsCornered", () => {
  test("keeps unchanged runs exact outside a locally rounded corner", () => {
    const read = humanPathRunsCornered([0, 10, 20], [0, 10, 30], [2]);
    assert.deepEqual(read.jet(8), [8, 1, 0]);
    // The ratio steps from 1 to 2 at 10 over a window of 2: the rounded corner adds 5/16 there.
    assert.deepEqual(read.jet(10), [10 + 5 / 16, 1.5, 15 / 32]);
    assert.deepEqual(read.jet(12), [14, 2, 0]);
    assert.equal(read(20), 30);
  });

  test("returns the shared identity for equal runs", () => {
    assert.strictEqual(humanPathRunsCornered([0, 10, 20], [0, 10, 20], [2]), humanPathRunsIdentity);
  });

  test("refuses a run that collapses or reverses, and unmatched windows", () => {
    assert.throws(() => humanPathRunsCornered([0, 10, 20], [0, 10, 10], [2]), /not monotone/);
    assert.throws(() => humanPathRunsCornered([0, 10, 20], [0, 10, 30], []), /one window per interior end/);
  });
});
