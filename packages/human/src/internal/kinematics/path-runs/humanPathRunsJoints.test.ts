import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsJoints } from "./humanPathRunsJoints";

describe("humanPathRunsJoints", () => {
  test("gives a straight path's run ends as zero and its length", () => {
    // |(5, 7, 5) - (2, 3, 5)| = 5.
    assert.deepEqual(humanPathRunsJoints([[2, 3, 5], [5, 7, 5]], []), [0, 5]);
  });

  test("puts an interior run end of an unturned centre at its arclength", () => {
    const ends: number[] = humanPathRunsJoints([[0, 0, 0], [4, 0, 0], [10, 0, 0]], [0]);
    assert.equal(ends.length, 3);
    assert.equal(ends[0], 0);
    assert.ok(Math.abs((ends[1] ?? NaN) - 4) <= 1e-12, `${ends}`);
    assert.ok(Math.abs((ends[2] ?? NaN) - 10) <= 1e-12, `${ends}`);
  });

  test("refuses a path its jointed-path owner refuses, naming itself", () => {
    // A real turn needs a positive half length.
    assert.throws(() => humanPathRunsJoints([[0, 0, 0], [10, 0, 0], [10, 6, 0]], [0]), /^Error: path runs: /);
  });
});
