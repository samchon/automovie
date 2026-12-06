import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { distinctRoots } from "./distinctRoots";

describe("distinctRoots", () => {
  test("sorts in place and drops repeats", () => {
    const roots: number[] = [0.5, 0.25, 0.5, 0];
    assert.deepEqual(distinctRoots(roots), [0, 0.25, 0.5]);
    assert.deepEqual(roots, [0, 0.25, 0.5, 0.5]);
  });
});
