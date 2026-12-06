import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { bezierSpeedBound } from "./bezierSpeedBound";

describe("bezierSpeedBound", () => {
  it("is exact for a straight segment at constant speed", () => {
    // A line from 0 to 3 over 2 s, as a cubic with evenly spaced controls.
    assert.equal(bezierSpeedBound([[0], [1], [2], [3]], 2), 1.5);
  });

  it("uses the longest control leg times the degree and bounds the sampled speed", () => {
    const points: number[][] = [[0, 0], [1, 2], [3, 2], [4, 0]];
    const bound: number = bezierSpeedBound(points, 1);
    assert.equal(bound, 3 * Math.sqrt(5));
    // B'(u) = 3 sum C(2,k) u^k (1-u)^(2-k) (P_{k+1} - P_k), read at many u.
    for (let i: number = 0; i <= 100; i++) {
      const u: number = i / 100;
      const s: number = 1 - u;
      const legs: number[][] = [[1, 2], [2, 0], [1, -2]];
      const w: number[] = [s * s, 2 * u * s, u * u];
      const dx: number = 3 * legs.reduce((sum, leg, k) => sum + w[k]! * leg[0]!, 0);
      const dy: number = 3 * legs.reduce((sum, leg, k) => sum + w[k]! * leg[1]!, 0);
      assert.ok(Math.hypot(dx, dy) <= bound + 1e-12);
    }
  });

  it("bounds a single point by zero", () => {
    assert.equal(bezierSpeedBound([[1, 2, 3]], 1), 0);
  });
});
