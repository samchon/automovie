import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareTiedHingedSwivelComparison } from "./prepareTiedHingedSwivelComparison";

describe("prepareTiedHingedSwivelComparison", () => {
  test("orders by deviation without a tie width, reading exact values only when needed", () => {
    const better = prepareTiedHingedSwivelComparison();
    let exactReads: number = 0;
    const lazy = { overshoot: 0, deviation: 1, exact: () => (++exactReads, 1.5) };
    assert.equal(better({ overshoot: 0, deviation: 1 }, { overshoot: 0, deviation: 2 }), true);
    assert.equal(better({ overshoot: 0, deviation: 2 }, { overshoot: 0, deviation: 2 }), false);
    // The bound 1 < 2 leads; its exact 1.5 still beats 2.
    assert.equal(better(lazy, { overshoot: 0, deviation: 2 }), true);
    assert.equal(exactReads, 1);
  });

  test("compares buckets of the tie width and breaks a tie by the second key", () => {
    const better = prepareTiedHingedSwivelComparison(1);
    const a = { overshoot: 0, deviation: 0.2, tiebreak: () => 5 };
    const b = { overshoot: 0, deviation: 0.9, tiebreak: () => 1 };
    // Both lie in bucket 0, so the smaller second key wins.
    assert.equal(better(a, b), false);
    assert.equal(better(b, a), true);
    assert.equal(better({ overshoot: 0, deviation: 0.9 }, { overshoot: 0, deviation: 1.1 }), true);
  });

  test("is a strict order: a candidate never beats itself", () => {
    for (const better of [prepareTiedHingedSwivelComparison(), prepareTiedHingedSwivelComparison(0.5)]) {
      const score = { overshoot: 0, deviation: 0.7, tiebreak: () => 2 };
      assert.equal(better(score, score), false);
    }
  });
});
