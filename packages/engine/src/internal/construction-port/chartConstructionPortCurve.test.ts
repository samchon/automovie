import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { chartConstructionPortCurve } from "./chartConstructionPortCurve";

describe("chartConstructionPortCurve", () => {
  // Centre 250 mm at phase 1, semi-axes 125 mm and 0.5 rad.
  const loop = (sense: 1 | -1, shape?: number[]): IAutoMovieConstructionPortLoop => ({
    centre: { station: 0.25, phase: 1 },
    semi: { stationMetres: 0.125, phaseRadians: 0.5 },
    sense,
    ...(shape === undefined ? {} : { shape }),
  });
  const close = (actual: [number, number][], expected: [number, number][]): void => {
    assert.equal(actual.length, expected.length);
    actual.forEach((point, k) => point.forEach((value, i) => assert.ok(Math.abs(value - expected[k]![i]!) < 1e-12, `${k}:${i} ${value}`)));
  };

  test("places one address per uniform clock on the full ellipse", () => {
    close(chartConstructionPortCurve(loop(1), 4).addresses, [
      [375, 1],
      [250, 1.5],
      [125, 1],
      [250, 0.5],
    ]);
  });

  test("scales each address by its shape share", () => {
    close(chartConstructionPortCurve(loop(1, [1, 0.5, 0, 1]), 4).addresses, [
      [375, 1],
      [250, 1.25],
      [250, 1],
      [250, 0.5],
    ]);
  });

  test("points every inward direction back toward the centre against the sense", () => {
    close(chartConstructionPortCurve(loop(1), 4).inward, [
      [-125, 0],
      [0, -0.5],
      [125, 0],
      [0, 0.5],
    ]);
    close(chartConstructionPortCurve(loop(-1), 4).inward, [
      [-125, 0],
      [0, 0.5],
      [125, 0],
      [0, -0.5],
    ]);
  });
});
