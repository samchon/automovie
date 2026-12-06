import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitBudget } from "./admitBudget";

describe("admitBudget", () => {
  test("admits one whole pass with a zero tolerance", () => {
    assert.doesNotThrow(() => admitBudget({ iterations: 1, tolerance: 0 }));
    assert.doesNotThrow(() => admitBudget({ iterations: 64, tolerance: 1e-3 }));
  });

  for (const [name, iterations] of [
    ["no pass", 0],
    ["a negative budget", -2],
    ["a fractional budget", 1.5],
  ] as const)
    test(`refuses ${name}`, () => {
      assert.throws(() => admitBudget({ iterations, tolerance: 0 }), RangeError);
    });

  test("refuses a negative tolerance", () => {
    assert.throws(() => admitBudget({ iterations: 4, tolerance: -1e-9 }), RangeError);
  });
});
