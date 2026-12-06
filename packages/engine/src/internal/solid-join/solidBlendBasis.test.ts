import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidBlendBasis } from "./solidBlendBasis";

describe("solidBlendBasis", () => {
  test("selects the start jet at 0 and the end jet at 1", () => {
    // Weight order: start point, first, second, then end second, first, point.
    assert.deepEqual(solidBlendBasis(0).map((row: number[]): number[] => row.map((x: number): number => x + 0)), [
      [1, 0, 0, 0, 0, 0],
      [0, 1, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0],
    ]);
    assert.deepEqual(solidBlendBasis(1).map((row: number[]): number[] => row.map((x: number): number => x + 0)), [
      [0, 0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1, 0],
      [0, 0, 0, 1, 0, 0],
    ]);
  });

  test("differentiates each row into the next and keeps the point weights a partition of unity", () => {
    const h: number = 1e-5;
    for (const t of [0.15, 0.4, 0.5, 0.85]) {
      const [w, d, dd] = solidBlendBasis(t) as [number[], number[], number[]];
      const ahead: number[][] = solidBlendBasis(t + h);
      const behind: number[][] = solidBlendBasis(t - h);
      for (let k: number = 0; k < 6; k++) {
        assert(Math.abs((ahead[0]![k]! - behind[0]![k]!) / (2 * h) - d[k]!) < 1e-8, `first ${k} at ${t}`);
        assert(Math.abs((ahead[1]![k]! - behind[1]![k]!) / (2 * h) - dd[k]!) < 1e-7, `second ${k} at ${t}`);
      }
      assert(Math.abs(w[0]! + w[5]! - 1) < 1e-15);
    }
  });
});
