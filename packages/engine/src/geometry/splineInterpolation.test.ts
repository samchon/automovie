import {
  AutoMovieEngineNaturalSpline,
  AutoMovieEnginePeriodicCubic,
  AutoMovieEngineSplineCurve,
} from "@automovie/engine";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("spline interpolation", () => {
  test("interpolates its natural knots and continues outside the domain with linear endpoint derivatives", (): void => {
    function near(a: number, b: number, e: number = 1e-12): boolean {
      return Math.abs(a - b) <= e;
    }
    const xs: number[] = [0, 1, 3, 4];
    const ys: number[] = [0, 2, 1, 3];
    const spline = AutoMovieEngineNaturalSpline.create(xs, ys);

    assert(
      [0, -3.75, 3.75, 0].every((m: number, i: number): boolean =>
        near(spline.curvatures[i]!, m),
      ),
      "curvatures",
    );
    assert(
      xs.every((x: number, i: number): boolean =>
        near(AutoMovieEngineNaturalSpline.evaluate(spline, x), ys[i]!),
      ),
      "knots",
    );

    const [d1, d2] = AutoMovieEngineNaturalSpline.derivative(spline, 2);
    assert(
      near(AutoMovieEngineNaturalSpline.evaluate(spline, 2), 1.5) &&
        near(d1, -1.125) &&
        near(d2, 0) &&
        near(AutoMovieEngineNaturalSpline.jerk(spline, 2), 3.75),
      "x = 2",
    );
    const read = AutoMovieEngineNaturalSpline.read(spline, 2);
    assert(
      near(read[0], 1.5) && near(read[1], -1.125) && near(read[2], 0),
      "read",
    );

    assert(
      near(AutoMovieEngineNaturalSpline.evaluate(spline, -1), -2.625),
      "before",
    );
    const [e1, e2] = AutoMovieEngineNaturalSpline.derivative(spline, 5);
    assert(
      near(AutoMovieEngineNaturalSpline.evaluate(spline, 5), 5.625) &&
        near(e1, 2.625) &&
        e2 === 0 &&
        AutoMovieEngineNaturalSpline.jerk(spline, 5) === 0,
      "after",
    );
  });

  test("repeats symmetric periodic samples and encloses the evaluated range", (): void => {
    function near(a: number, b: number, e: number = 1e-12): boolean {
      return Math.abs(a - b) <= e;
    }

    const m: number = 8;
    const samples: number[] = Array.from(
      { length: m },
      (_: unknown, j: number): number => Math.cos((2 * Math.PI * j) / m),
    );
    const at = AutoMovieEngineNaturalSpline.periodic(samples);
    assert(
      samples.every((y: number, j: number): boolean =>
        near(at((2 * Math.PI * j) / m), y),
      ),
      "samples",
    );
    const probes: number[] = Array.from(
      { length: 2000 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 2000 + 0.0003,
    );
    assert(
      probes.every(
        (psi: number): boolean =>
          near(at(psi + 2 * Math.PI), at(psi), 1e-12) &&
          near(at(-psi), at(psi), 1e-12) &&
          Math.abs(at(psi) - Math.cos(psi)) <= 0.005,
      ),
      "periodic, even, close",
    );
    assert(
      probes.every((psi: number): boolean =>
        near(AutoMovieEngineNaturalSpline.periodic([2, 2, 2])(psi), 2),
      ),
      "constant",
    );

    const cubic = AutoMovieEnginePeriodicCubic.create(samples);
    const [low, high] = cubic.range();
    assert(
      probes.every(
        (psi: number): boolean => cubic.at(psi) >= low && cubic.at(psi) <= high,
      ) &&
        low >= -1.01 &&
        high <= 1.01,
      "range",
    );
    assert(
      throwsError(
        (): unknown => AutoMovieEnginePeriodicCubic.create([1, 2]).range(),
        "periodic cubic range unavailable",
      ),
      "two controls",
    );
  });

  test("keeps periodic interpolation and derivatives consistent and suppresses the cutoff harmonic", (): void => {
    const N: number = 8;
    const points: [number, number][] = Array.from(
      { length: N },
      (_: unknown, m: number): [number, number] => [
        3 * Math.cos((2 * Math.PI * m) / N),
        2 * Math.sin((2 * Math.PI * m) / N),
      ],
    );
    const c: number[] = AutoMovieEngineSplineCurve.interpolate(points);
    function near(a: number, b: number, e: number): boolean {
      return Math.abs(a - b) <= e;
    }

    const knot = AutoMovieEngineSplineCurve.evaluate(c, N, (2 * Math.PI * 3) / N);
    assert(
      near(knot[0], (c[2]! + 4 * c[3]! + c[4]!) / 6, 1e-12) &&
        near(knot[1], (c[N + 2]! + 4 * c[N + 3]! + c[N + 4]!) / 6, 1e-12),
      "knot rule",
    );

    assert(
      points.every((p: [number, number], m: number): boolean => {
        const v = AutoMovieEngineSplineCurve.evaluate(
          c,
          N,
          (2 * Math.PI * m) / N,
        );
        return near(v[0], p[0], 1e-9) && near(v[1], p[1], 1e-9);
      }),
      "interpolate",
    );
    assert(
      near(
        c.slice(0, N).reduce((s: number, x: number): number => s + x, 0) / N,
        0,
        1e-12,
      ),
      "mean",
    );

    const h: number = 1e-5;
    for (const t of [0.3, 2.2, 5.9]) {
      const j = AutoMovieEngineSplineCurve.jet(c, N, t);
      const plus = AutoMovieEngineSplineCurve.jet(c, N, t + h);
      const minus = AutoMovieEngineSplineCurve.jet(c, N, t - h);
      assert(
        [0, 1].every(
          (k: number): boolean =>
            near((plus[k]! - minus[k]!) / (2 * h), j[k + 2]!, 1e-6) &&
            near((plus[k + 2]! - minus[k + 2]!) / (2 * h), j[k + 4]!, 1e-5),
        ),
        `jet ${t}`,
      );
      const e = AutoMovieEngineSplineCurve.evaluate(c, N, t);
      assert(
        e.every((x: number, k: number): boolean => near(x, j[k]!, 1e-12)),
        `evaluate ${t}`,
      );
      assert(
        AutoMovieEngineSplineCurve.evaluate(c, N, t + 2 * Math.PI).every(
          (x: number, k: number): boolean => near(x, e[k]!, 1e-9),
        ),
        `turn ${t}`,
      );
    }

    const samples: [number, number][] = Array.from(
      { length: 32 },
      (_: unknown, m: number): [number, number] => {
        const v = AutoMovieEngineSplineCurve.evaluate(
          c,
          N,
          (2 * Math.PI * m) / 32,
        );
        return [v[0], v[1]];
      },
    );
    const fitted: number[] = AutoMovieEngineSplineCurve.project(samples, N);
    assert(
      fitted.every((x: number, k: number): boolean => near(x, c[k]!, 1e-9)),
      "project",
    );
    const smooth: number[] = AutoMovieEngineSplineCurve.project(samples, N, 2);
    assert(
      near(
        smooth.slice(0, N).reduce((s: number, x: number): number => s + x, 0) / N,
        0,
        1e-9,
      ),
      "penalized mean",
    );
    const wave: [number, number][] = Array.from(
      { length: 32 },
      (_: unknown, m: number): [number, number] => [
        Math.cos((3 * 2 * Math.PI * m) / 32),
        0,
      ],
    );
    const plain: number[] = AutoMovieEngineSplineCurve.project(wave, N);
    const halved: number[] = AutoMovieEngineSplineCurve.project(wave, N, 3);
    assert(
      plain.every((x: number, k: number): boolean =>
        near(halved[k]!, x / 2, 1e-9),
      ) && plain.some((x: number): boolean => Math.abs(x) > 0.1),
      "half at the cutoff",
    );
    assert(
      throwsError(
        (): unknown =>
          AutoMovieEngineSplineCurve.project(samples.slice(0, 30), N),
        "not a multiple of 8",
      ),
      "multiple",
    );

    assert.deepStrictEqual(AutoMovieEngineSplineCurve.width(N), N, "width");
  });
});
