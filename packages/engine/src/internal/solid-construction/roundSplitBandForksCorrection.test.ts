import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { roundSplitBandForksCorrection } from "./roundSplitBandForksCorrection";

describe("roundSplitBandForksCorrection", () => {
  // F(s, c) = w(s)^k g(c / w(s)) with w(s) = 1 + s^2 and g(t) = t^3, read at s = 1, c = 1.
  const w = (s: number): number => 1 + s * s;
  const g = (t: number): number => t * t * t;
  const read = (power: 1 | 2, positive: boolean): number[] => {
    const t: number = 0.5;
    return roundSplitBandForksCorrection(power, t, 2, 2, 2, [g(t), 3 * t * t, 6 * t], positive);
  };
  const oracle = (power: 1 | 2, positive: boolean) => (s: number, c: number): number => {
    const t: number = c / w(s);
    const shape: number = g(t) - (positive ? (power === 1 ? t : (t * t) / 2) : 0);
    return w(s) ** power * shape;
  };
  const differences = (F: (s: number, c: number) => number): number[] => {
    const h: number = 1e-4;
    const f = (ds: number, dc: number): number => F(1 + ds, 1 + dc);
    return [
      f(0, 0),
      (f(h, 0) - f(-h, 0)) / (2 * h),
      (f(0, h) - f(0, -h)) / (2 * h),
      (f(h, 0) - 2 * f(0, 0) + f(-h, 0)) / (h * h),
      (f(h, h) - f(h, -h) - f(-h, h) + f(-h, -h)) / (4 * h * h),
      (f(0, h) - 2 * f(0, 0) + f(0, -h)) / (h * h),
    ];
  };

  for (const power of [1, 2] as const)
    for (const positive of [false, true])
      test(`matches finite differences of w^k g(c / w) at power ${power}${positive ? " less the positive power" : ""}`, () => {
        const actual: number[] = read(power, positive);
        const expected: number[] = differences(oracle(power, positive));
        actual.forEach((value: number, index: number): void =>
          assert.ok(Math.abs(value - expected[index]!) < 1e-5, `${index}: ${value} vs ${expected[index]}`),
        );
      });

  test("reads the hand values at power one", () => {
    // p = 1/8, v = 3/4, vv = 3; slope = p - t v = -1/4, mixed = -3/2, bend = 3/4; w0 = 1/2, w1 = 1;
    // F_ss = w0 dw^2 bend + w1 ddw slope = 3/2 - 1/2.
    assert.deepEqual(read(1, false), [0.25, -0.5, 0.75, 1, -1.5, 1.5]);
  });
});
