import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareSettling } from "./prepareSettling";
import { prepareSwept } from "./prepareSwept";

describe("prepareSwept", () => {
  test("reads a settling tractrix by the stable steady state below |p| = 1", () => {
    const swept: (s: number) => number = prepareSwept(0.5, 0.25, 2, 0.7);
    const settling: (s: number) => number = prepareSettling(0.5, 2, 0.7);
    for (const s of [0, 1, -3]) assert.equal(swept(s), settling(s));
  });

  test("solves 1/(u − r) = 1/(u₀ − r) − κs/2 at |p| = 1", () => {
    const start: number = 0.6;
    const curvature: number = 0.5;
    const swept: (s: number) => number = prepareSwept(1, curvature, 2, start);
    const u0: number = Math.tan(start / 2);
    for (const s of [0, 0.4, 1.2]) {
      const u: number = 1 + 1 / (1 / (u0 - 1) - (curvature * s) / 2);
      assert.ok(nclose(swept(s), Math.atan(u) - start / 2, 1e-14));
    }
  });

  test("winds u = P + Q tan(φ₀ + Qκs/2) above |p| = 1", () => {
    const p: number = 2;
    const curvature: number = 1;
    const start: number = 0.3;
    const swept: (s: number) => number = prepareSwept(p, curvature, p / curvature, start);
    const big: number = 1 / p;
    const q: number = Math.sqrt(1 - big * big);
    const phase: number = Math.atan((Math.tan(start / 2) - big) / q);
    for (const s of [0, 0.5, 1]) {
      const u: number = big + q * Math.tan(phase + (q * curvature * s) / 2);
      assert.ok(nclose(swept(s), Math.atan(u) - start / 2, 1e-14));
    }
  });
});
