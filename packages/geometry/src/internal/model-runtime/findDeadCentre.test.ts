import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findDeadCentre } from "./findDeadCentre";

describe("findDeadCentre", (): void => {
  test("reuses middle evaluation when parabola step leaves followed coordinate unchanged across 8 and 16 queries", (): void => {
    for (const queries of [8, 16]) {
      let evals: number = 0;
      for (let i: number = 0; i < queries; ++i) {
        // Exact dyadic target and power-of-two probe keep the linear drive slope exact (1).
        const targetDriver: number = (1 + i) / 32;
        const found = findDeadCentre(
          {
            miss: (driver: number, followed: number): number => {
              ++evals;
              const d: number = followed - 1;
              return driver - targetDriver + d * d;
            },
            met: 1e-12,
            most: 1,
            probe: [1 / 65_536, 1 / 65_536],
          },
          [0, 1],
          1,
        );
        assert.ok(found !== null);
        assert.ok(Math.abs(found[0] - targetDriver) <= 1e-10);
        assert.equal(found[1], 1);
      }
      // At symmetric followed = 1, turn === 0 so followed + turn === followed.
      // Round 0: 3 parabola probes (middle reused) + 2 drive probes = 5; Round 1: 3 probes (middle reused) -> 8/query.
      // Pre-fix called miss(driver, followed) again every round -> 10/query.
      assert.equal(evals, 8 * queries, `expected ${8 * queries} evals for ${queries} queries, got ${evals}`);
    }
  });
});
