import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { damped } from "./damped";

describe("damped", () => {
  test("adds the damping to the diagonal only, into a fresh matrix", () => {
    const A = [
      [1, 2],
      [3, 4],
    ];
    assert.deepEqual(damped(A, 0.5), [
      [1.5, 2],
      [3, 4.5],
    ]);
    assert.deepEqual(A, [
      [1, 2],
      [3, 4],
    ]);
  });
});
