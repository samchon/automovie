import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";
import { humanPathRunsMap } from "./humanPathRunsMap";

describe("humanPathRunsMap", () => {
  test("keeps each station's run and tau, independent of later edits to the run arrays", () => {
    const from: number[] = [0, 8, 12];
    const to: number[] = [10, 14, 22];
    const read = humanPathRunsMap(from, to);
    from[1] = 2;
    to[1] = 15;
    // -2 is tau -1/4 of run 0 (4 long on the person); 10 is tau 1/2 of run 1 (8 long); 14 is tau 3/2 of run 1.
    assert.deepEqual([-2, 4, 8, 10, 14].map(read), [9, 12, 14, 18, 26]);
  });

  test("returns the shared identity for equal runs", () => {
    assert.strictEqual(humanPathRunsMap([1, 3], [1, 3]), humanPathRunsIdentity);
  });

  test("refuses unmatched or unordered run ends", () => {
    assert.throws(() => humanPathRunsMap([0, 1], [0, 1, 2]), /matching run ends/);
    assert.throws(() => humanPathRunsMap([0, 1, 1], [0, 1, 2]), /must be increasing/);
  });
});
