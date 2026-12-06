import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { pinnedElasticaChord } from "./pinnedElasticaChord";

describe("pinnedElasticaChord", () => {
  test("keeps the straight rod's chord equal to its arc", () => {
    assert.ok(Math.abs(pinnedElasticaChord(0) - 1) <= 1e-15);
  });

  test("gives 2E/K - 1 at m = 1/2 from tabulated integrals", () => {
    // E(1/2) = 1.3506438810476755, K(1/2) = 1.8540746773013719.
    const expected: number = (2 * 1.3506438810476755) / 1.8540746773013719 - 1;
    assert.ok(Math.abs(pinnedElasticaChord(0.5) - expected) <= 2e-15);
  });

  test("falls monotonically as the slope grows", () => {
    let before: number = pinnedElasticaChord(0);
    for (const m of [0.1, 0.3, 0.5, 0.7, 0.9, 0.99]) {
      const chord: number = pinnedElasticaChord(m);
      assert.ok(chord < before, `m ${m}`);
      before = chord;
    }
  });

  test("shortens by m to first order in the parameter", () => {
    // K ≈ π/2 (1 + m/4), E ≈ π/2 (1 - m/4), so d/L ≈ 1 - m.
    const m: number = 1e-6;
    assert.ok(Math.abs(pinnedElasticaChord(m) - (1 - m)) <= 1e-11);
  });
});
