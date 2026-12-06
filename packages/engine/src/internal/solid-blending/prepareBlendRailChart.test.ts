import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import { prepareBlendRailChart } from "./prepareBlendRailChart";

describe("prepareBlendRailChart", () => {
  const turn: number = 2 * Math.PI;
  const close = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-12): void =>
    actual.forEach((x: number, k: number): void => assert.ok(Math.abs(x - expected[k]!) < tolerance, `${k}: ${x} vs ${expected[k]}`));

  test("reads a ring that winds once as a linear phase advance", () => {
    // Station 5 and phase 2 pi k / 8: the residual phase field is zero.
    const points: CarrySolidBlendRailV2[] = Array.from({ length: 8 }, (_, k): CarrySolidBlendRailV2 => [5, (turn * k) / 8]);
    const chart = prepareBlendRailChart(points, turn);
    for (const c of [0, 1, 2.5, 6]) {
      const curve = chart.at(c);
      close(curve.p, [5, c]);
      close(curve.d1, [0, 1]);
      close(curve.d2, [0, 0]);
    }
    close(chart.jerk(1), [0, 0]);
  });

  test("passes through its points at uniform clocks without a period", () => {
    const points: CarrySolidBlendRailV2[] = [
      [0, 0],
      [1, 2],
      [0, 1],
      [-1, -1],
    ];
    const chart = prepareBlendRailChart(points, undefined);
    points.forEach((point: CarrySolidBlendRailV2, k: number): void => close(chart.at((turn * k) / 4).p, point));
  });

  test("unwraps phases across the period's seam before interpolating", () => {
    const points: CarrySolidBlendRailV2[] = [
      [0, 6],
      [0, 0.1],
      [0, 0.2],
      [0, 0.3],
    ];
    const chart = prepareBlendRailChart(points, turn);
    close(chart.at(turn / 4).p, [0, 0.1 + turn]);
    close(chart.at(turn / 2).p, [0, 0.2 + turn]);
  });

  test("exposes the periodic station field through the stations", () => {
    const points: CarrySolidBlendRailV2[] = [
      [1, 0],
      [3, 0],
      [1, 0],
      [3, 0],
    ];
    const chart = prepareBlendRailChart(points, undefined);
    close([chart.u.at(0)[0], chart.u.at(turn / 4)[0], chart.u.at(turn / 2)[0]], [1, 3, 1]);
  });
});
