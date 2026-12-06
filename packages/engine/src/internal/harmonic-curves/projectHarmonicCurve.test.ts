import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectHarmonicCurve } from "./projectHarmonicCurve";

describe("projectHarmonicCurve", () => {
  test("recovers the Fourier coefficients of uniformly sampled harmonics", () => {
    // x = 1 + 2 cos t - sin 2t, z = 3 sin t + 0.5 cos 2t at eight phases.
    const n: number = 8;
    const samples: [number, number][] = Array.from(
      { length: n },
      (_: unknown, i: number): [number, number] => {
        const t: number = (2 * Math.PI * i) / n;
        return [
          1 + 2 * Math.cos(t) - Math.sin(2 * t),
          3 * Math.sin(t) + 0.5 * Math.cos(2 * t),
        ];
      },
    );
    const expected: number[] = [1, 2, 0, 0, -1, 0, 0, 3, 0.5, 0];
    projectHarmonicCurve(samples, 2).forEach((v: number, i: number): void =>
      assert.ok(Math.abs(v - expected[i]!) <= 1e-14, `${i}: ${v}`),
    );
  });

  test("rejects too few samples for the order", () => {
    assert.throws(
      () =>
        projectHarmonicCurve(
          [
            [0, 0],
            [1, 0],
          ],
          1,
        ),
      /Harmonic projection needs more samples than terms/,
    );
  });
});
