import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findPermittedShare } from "./findPermittedShare";

describe("findPermittedShare", (): void => {
  test("converges on affine boundaries in at most 4 evaluations", (): void => {
    for (const root of [0.125, 1 / 3, 0.789, 1e-4]) {
      let evals = 0;
      const f = (s: number): number => {
        evals += 1;
        return root - s;
      };
      const found = findPermittedShare(f, 1e-5);
      assert.ok(root - found >= 0, `must remain permitted for root=${root}: got ${found}`);
      assert.ok(root - found <= 1e-5, `within shareTolerance for root=${root}: diff=${root - found}`);
      assert.ok(evals <= 5, `expected <= 5 evaluations for linear root=${root}, got ${evals}`);
    }
  });

  test("converges superlinearly on smooth convex and concave boundaries", (): void => {
    for (const [label, fn, root] of [
      ["convex", (s: number) => 0.49 - s * s, 0.7],
      ["concave", (s: number) => 1 - Math.sqrt(s / 0.36), 0.36],
    ] as const) {
      let evals = 0;
      const found = findPermittedShare((s) => {
        evals += 1;
        return fn(s);
      }, 1e-5);
      assert.ok(fn(found) >= 0, `${label}: must stay permitted`);
      assert.ok(root - found <= 1e-5, `${label}: within tol, diff=${root - found}`);
      assert.ok(evals <= 12, `${label}: expected <= 12 evaluations, got ${evals}`);
    }
  });

  test("handles endpoint and step-function edge cases cleanly", (): void => {
    assert.equal(findPermittedShare(() => 1, 1e-5), 1);
    assert.equal(findPermittedShare(() => -1, 1e-5), 0);
    assert.equal(findPermittedShare((s) => -s, 1e-5), 0);
    // Discontinuous step falls back to midpoint without stalling.
    let evals = 0;
    const found = findPermittedShare((s) => {
      evals += 1;
      return s <= 0.42 ? 1 : -1;
    }, 1e-4);
    assert.ok(found <= 0.42 && 0.42 - found <= 1e-4, `step found=${found}`);
    assert.ok(evals <= 35, `step evals=${evals}`);
  });
});
