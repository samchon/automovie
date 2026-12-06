import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readLoftSeamSlopes } from "./readLoftSeamSlopes";

describe("readLoftSeamSlopes", () => {
  test("reads the secant of a line at every knot", () => {
    const t: number[] = [0, 2, 3, 7];
    const values: number[][] = t.map((x: number): number[] => [3 * x + 1]);
    assert.deepEqual(readLoftSeamSlopes(t, values), [[3], [3], [3], [3]]);
  });

  test("matches hand slopes of the natural spline through 0, 1 and 4", () => {
    // M = (0, 3, 0): s0 = 1 - 3/6, s1 = 3 - 6/6, s2 = 3 + 3/6.
    assert.deepEqual(readLoftSeamSlopes([0, 1, 2], [[0], [1], [4]]), [
      [0.5],
      [2],
      [3.5],
    ]);
  });

  test("agrees from both sides of an interior knot, the spline's C1 join", () => {
    const t: number[] = [0, 1, 3];
    const values: number[][] = [[0], [1], [9]];
    // M = (0, 3, 0) by hand; the left interval reads s1 = secant0 + h0 (M0 + 2 M1) / 6.
    const left: number = 1 + (1 * (0 + 2 * 3)) / 6;
    assert.equal(readLoftSeamSlopes(t, values)[1]![0], left);
  });

  test("reads supplied second derivatives instead of solving them", () => {
    const zero: number[][] = [[0], [0], [0]];
    assert.deepEqual(readLoftSeamSlopes([0, 1, 2], [[0], [1], [4]], zero), [
      [1],
      [3],
      [3],
    ]);
  });
});
