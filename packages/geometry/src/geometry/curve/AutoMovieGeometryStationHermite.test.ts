import { AutoMovieGeometryStationHermite as Hermite } from "./AutoMovieGeometryStationHermite";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieStationHermite } from "./IAutoMovieStationHermite";
import type { IAutoMovieLoftSectionFrame } from "../loft/IAutoMovieLoftSectionFrame";

describe("station Hermite interpolation", () => {
  test("selects exact endpoint values or slope and omits curvature in cubic mode", () => {
    assert.deepEqual(Hermite.weights(0, 2, 0, true), [1, 0, 0, 0, 0, 0]);
    assert.deepEqual(Hermite.weights(1, 2, 0, true), [0, 0, 0, 0, 0, 1]);
    assert.deepEqual(Hermite.weights(0, 2, 1, false), [0, 1, 0, 0, 0, 0]);
    assert.deepEqual(Hermite.weights(0.3, 2, 0, false).slice(2, 4), [0, 0]);
  });

  test("reproduces independent cubic and quintic values, slopes and curvatures", () => {
    const cubic = (s: number): readonly number[] => [s ** 3 - s, 3 * s ** 2 - 1, 6 * s];
    const quintic = (s: number): readonly number[] => [
      s ** 5 - 2 * s ** 3 + s, 5 * s ** 4 - 6 * s ** 2 + 1, 20 * s ** 3 - 12 * s,
    ];
    for (const [polynomial, useCurvature] of [[cubic, false], [quintic, true]] as const) {
      const given = polynomial(1.6);
      for (const order of [0, 1, 2] as const) {
        const weights = Hermite.weights(0.3, 2, order, useCurvature);
        const actual = Hermite.combine(end(polynomial(1)), end(polynomial(3)), weights);
        assert.ok(Math.abs(actual[0]! - given[order]!) <= 1e-12);
      }
    }
  });

  test("preserves frame numbers and evaluates a single component without cross-talk", () => {
    const frame: IAutoMovieLoftSectionFrame = {
      origin: [0, 5, 0], u: [1, 0, 0], v: [0, 0, -1],
    };
    const packed = [0, 5, 0, 1, 0, 0, 0, 0, -1];
    assert.deepEqual(Hermite.flat(frame), packed);
    assert.deepEqual(Hermite.unflat(packed), frame);
    const first: IAutoMovieStationHermite.IEnd = { value: [100, 1], slope: [200, 4] };
    const last: IAutoMovieStationHermite.IEnd = { value: [300, 3], slope: [400, 0] };
    // At half of a two-unit cubic interval the slope weights are +1/4 and -1/4.
    assert.equal(Hermite.component(first, last, [0.5, 0.25, 0, 0, -0.25, 0.5], 1), 3);
  });
});

function end([value, slope, curvature]: readonly number[]): IAutoMovieStationHermite.IEnd {
  return { value: [value!], slope: [slope!], curvature: [curvature!] };
}
