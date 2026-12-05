import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineSolidChain } from "./AutoMovieEngineSolidChain";
import { AutoMovieEngineSplineCurve } from "./AutoMovieEngineSplineCurve";

test("keeps exact declared ends and refuses exterior points and jets", () => {
  const intervals: [number, number][] = [
    [0, 3 / 7],
    [-3 / 7, 0],
    [0, 1],
  ];
  for (const [lo, hi] of intervals) {
    const surface = AutoMovieEngineSolidChain.surface(tube(lo, hi));
    assert(surface?.point !== undefined && surface.jet !== undefined);
    assert.deepEqual(surface.domain, [lo, hi]);
    assert.equal(surface.point(lo, 0)[1], lo);
    assert.equal(surface.point(hi, 0)[1], hi);
    for (const share of [0.25, 0.5, 0.75]) {
      const station = lo + (hi - lo) * share;
      assert(Math.abs(surface.point(station, 0)[1] - station) < 1e-12);
    }
    for (const outside of [lo - Number.EPSILON, hi + Number.EPSILON]) {
      assert.throws(() => surface.point!(outside, 0), /owned original domain/);
      assert.throws(() => surface.jet!(outside, 0), /owned original domain/);
    }
  }
});

function tube(lo: number, hi: number): IAutoMovieLoftChain {
  const count = 16;
  const coefficients = AutoMovieEngineSplineCurve.interpolate(
    Array.from({ length: count }, (_, i): [number, number] => {
      const phase = (2 * Math.PI * i) / count;
      return [Math.cos(phase), Math.sin(phase)];
    }),
  );
  return {
    name: "endpoint-tube",
    basis: "spline",
    order: count,
    rule: "polar",
    samples: count,
    orientation: 1,
    layers: [lo, hi].map(
      (station): IAutoMovieLoftChain.ILayer => ({
        y: station,
        coefficients,
        slopes: new Array<number>(coefficients.length).fill(0),
        curvatures: new Array<number>(coefficients.length).fill(0),
        frame: { origin: [0, station, 0], u: [1, 0, 0], v: [0, 0, 1] },
        frameSlopes: { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
        frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
      }),
    ),
  };
}
