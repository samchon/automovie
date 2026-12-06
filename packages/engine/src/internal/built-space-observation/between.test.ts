import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { between } from "./between";

void test("solves when a linear value lies between two bounds", (): void => {
  // 1 + 2t is in [3, 7] for t in [1, 3].
  assert.deepEqual(between({ start: 1, rate: 2 }, 3, 7), { lo: 1, hi: 3 });
  // A falling value swaps the roots: 7 − 2t is in [3, 7] for t in [0, 2].
  // The upper root is (7 - 7) / -2, a negative zero.
  assert.deepEqual(between({ start: 7, rate: -2 }, 3, 7), { lo: -0, hi: 2 });
});

void test("answers all time or never for a constant value", (): void => {
  assert.deepEqual(between({ start: 4, rate: 0 }, 3, 7), { lo: -Infinity, hi: Infinity });
  assert.deepEqual(between({ start: 3, rate: 0 }, 3, 7), { lo: -Infinity, hi: Infinity });
  assert.equal(between({ start: 8, rate: 0 }, 3, 7), null);
});
