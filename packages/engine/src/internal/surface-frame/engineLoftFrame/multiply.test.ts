import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { multiply } from "./multiply";

test("multiplies rows of the left matrix by columns of the right", () => {
  const a: number[][] = [
    [1, 2, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const b: number[][] = [
    [1, 0, 0],
    [3, 1, 0],
    [0, 0, 2],
  ];
  // Row 0: (1 + 2·3, 2·1, 0); row 1: (3, 1, 0); row 2: (0, 0, 2).
  assert.deepEqual(multiply(a, b), [
    [7, 2, 0],
    [3, 1, 0],
    [0, 0, 2],
  ]);
  // Products of shears do not commute.
  assert.deepEqual(multiply(b, a), [
    [1, 2, 0],
    [3, 7, 0],
    [0, 0, 2],
  ]);
});

test("keeps a matrix under the identity on either side", () => {
  const identity: number[][] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const m: number[][] = [
    [2, -1, 4],
    [0.5, 3, -2],
    [7, 0, 1],
  ];
  assert.deepEqual(multiply(identity, m), m);
  assert.deepEqual(multiply(m, identity), m);
});
