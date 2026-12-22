import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareDenseCholesky } from "../../dense-linear-algebra/prepareDenseCholesky";
import { prepareIncrementalLdl } from "../../dense-linear-algebra/prepareIncrementalLdl";
import { solveActiveSetLdp } from "./solveActiveSetLdp";

describe("solveActiveSetLdp", (): void => {
  test("takes zero-pivot fast path when unconstrained step is already feasible", (): void => {
    const H: number[][] = [
      [2, 0],
      [0, 3],
    ];
    const lower: Float64Array = new Float64Array(4);
    assert.notEqual(prepareDenseCholesky(H, 0, lower), null);
    const ldl = prepareIncrementalLdl({ maxDimension: 2, maxActive: 4 });
    const res = solveActiveSetLdp(
      2,
      lower,
      [1, -1],
      [
        [1, 0],
        [0, 1],
      ],
      [0, 1],
      [-5, -5],
      ldl,
    );
    assert.equal(res.status, "optimal");
    if (res.status === "optimal") {
      assert.equal(res.pivots, 0);
      assert.deepEqual(res.active, []);
      assert.deepEqual(res.h, [1, -1]);
    }
  });

  test("solves coupled multi-inequality QP with constraint add and Gill C1 drop", (): void => {
    // Minimize 0.5 ||h - [3, 2, -4]||_H^2 with H = diag(2, 1, 4) subject to:
    //   c0: h0 + h1 - 2 <= 0  (active at optimum)
    //   c1: h0 - 0.5 <= 0     (active initially or competing)
    //   c2: -h2 - 1 <= 0      (h2 >= -1, active at optimum)
    //   c3: h0 + h1 + h2 - 5 <= 0 (inactive redundant)
    // Exact separable KKT solution:
    //   h2 = -1 (since h_unc2 = -4 < -1)
    //   Minimize (h0 - 3)^2 + 0.5*(h1 - 2)^2 s.t. h0 <= 0.5 and h0 + h1 <= 2:
    //   At h0 = 0.5, h1 = 1.5 satisfies h0 + h1 = 2; duals:
    //     2*(0.5 - 3) + lam0 + lam1 = 0 => lam0 + lam1 = 5
    //     (1.5 - 2) + lam0 = 0 => lam0 = 0.5 > 0, lam1 = 4.5 > 0.
    //   So exact optimum is h = [0.5, 1.5, -1] with active set {0, 1, 2}.
    const H: number[][] = [
      [2, 0, 0],
      [0, 1, 0],
      [0, 0, 4],
    ];
    const lower: Float64Array = new Float64Array(9);
    assert.notEqual(prepareDenseCholesky(H, 0, lower), null);
    const ldl = prepareIncrementalLdl({ maxDimension: 3, maxActive: 6 });
    const res = solveActiveSetLdp(
      3,
      lower,
      [3, 2, -4],
      [
        [1, 1, 0],
        [1, 0, 0],
        [0, 0, -1],
        [1, 1, 1],
      ],
      [0, 1, 2],
      [-2, -0.5, -1, -5],
      ldl,
    );
    assert.equal(res.status, "optimal");
    if (res.status === "optimal") {
      assert.ok(Math.abs(res.h[0]! - 0.5) <= 1e-11, `h0=${res.h[0]}`);
      assert.ok(Math.abs(res.h[1]! - 1.5) <= 1e-11, `h1=${res.h[1]}`);
      assert.ok(Math.abs(res.h[2]! + 1) <= 1e-11, `h2=${res.h[2]}`);
      assert.deepEqual([...res.active].sort((a, b) => a - b), [0, 1, 2]);
    }
  });

  test("handles redundant parallel constraints via singular pivot and detects infeasibility", (): void => {
    const H: number[][] = [
      [1, 0],
      [0, 1],
    ];
    const lower: Float64Array = new Float64Array(4);
    assert.notEqual(prepareDenseCholesky(H, 0, lower), null);
    const ldl = prepareIncrementalLdl({ maxDimension: 2, maxActive: 6 });

    // Parallel redundant inequalities: h0 <= 1 and 2*h0 <= 1 (tighter: h0 <= 0.5).
    const redundant = solveActiveSetLdp(
      2,
      lower,
      [5, 0],
      [
        [1, 0],
        [2, 0],
      ],
      [0, 1],
      [-1, -1],
      ldl,
    );
    assert.equal(redundant.status, "optimal");
    if (redundant.status === "optimal") {
      assert.ok(Math.abs(redundant.h[0]! - 0.5) <= 1e-11, `h0=${redundant.h[0]}`);
      assert.ok(Math.abs(redundant.h[1]!) <= 1e-11);
    }

    // Mutually contradictory inequalities: h0 <= 0 and -h0 <= -1 (i.e. h0 >= 1).
    const infeasible = solveActiveSetLdp(
      2,
      lower,
      [0.5, 0],
      [
        [1, 0],
        [-1, 0],
      ],
      [0, 1],
      [0, 1],
      ldl,
    );
    assert.equal(infeasible.status, "infeasible");
  });

  test("softSlack = 1 solves penalized one-sided QP exactly even with conflicting rows and J1 = 0", (): void => {
    // Pure trust-region Hessian H = diag(2, 4), hUnc = [0, 0] (J1 = 0),
    // with 3 inequalities (q = 3 > m = 2), including two conflicting constraints:
    //   c0:  h0 + 1 <= 0  (violated at 0)
    //   c1: -h0 + 2 <= 0  (violated at 0, conflicts with c0)
    //   c2:  h1 - 5 <= 0  (satisfied at 0, inactive)
    // Exact minimizer of 0.5*(2*h0^2 + 4*h1^2) + 0.5*(max(0, h0+1)^2 + max(0, -h0+2)^2 + max(0, h1-5)^2):
    //   d/dh0 = 2*h0 + (h0 + 1) - (-h0 + 2) = 4*h0 - 1 = 0  =>  h0 = 0.25
    //   (check both active: h0+1 = 1.25 > 0, -h0+2 = 1.75 > 0)
    //   d/dh1 = 4*h1 = 0 => h1 = 0 (c2 = -5 <= 0 inactive).
    const H: number[][] = [
      [2, 0],
      [0, 4],
    ];
    const lower: Float64Array = new Float64Array(4);
    assert.notEqual(prepareDenseCholesky(H, 0, lower), null);
    const ldl = prepareIncrementalLdl({ maxDimension: 2, maxActive: 6 });
    const res = solveActiveSetLdp(
      2,
      lower,
      [0, 0],
      [
        [1, 0],
        [-1, 0],
        [0, 1],
      ],
      [0, 1],
      [1, 2, -5],
      ldl,
      undefined,
      1,
    );
    assert.equal(res.status, "optimal");
    if (res.status === "optimal") {
      assert.ok(Math.abs(res.h[0]! - 0.25) <= 1e-12, `h0=${res.h[0]}`);
      assert.ok(Math.abs(res.h[1]!) <= 1e-12, `h1=${res.h[1]}`);
      assert.deepEqual([...res.active].sort((a, b) => a - b), [0, 1]);
    }
  });
});
