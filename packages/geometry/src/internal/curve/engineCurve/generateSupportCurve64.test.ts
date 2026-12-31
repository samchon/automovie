import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGenerateSupportCurve64 } from "@automovie/interface";

import { generateSupportCurve64 } from "./generateSupportCurve64";

describe("generateSupportCurve64", () => {
  const ring: IAutoMovieGenerateSupportCurve64.IProps = {
    name: "ring",
    harmonics: [{ cosine: 10, sine: 0 }],
    spans: 4,
  };
  // Hermite cubic error factor sqrt(2) w^4 / 384 at quarter-turn width.
  const estimateFactor: number = (Math.SQRT2 * (Math.PI / 2) ** 4) / 384;
  const near = (actual: number, expected: number): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} != ${expected}`);

  test("fits a circle at quarter-turn phases with closed-form qualifications", () => {
    const fit = generateSupportCurve64(ring);
    assert.equal(fit.curve.unit, "mm");
    assert.equal(fit.curve.phaseUnit, "turn");
    assert.equal(fit.curve.closed, true);
    assert.deepStrictEqual(fit.curve.phaseIntervals, [0.25, 0.25, 0.25, 0.25]);
    assert.deepStrictEqual(fit.curve.spans[0]![0], [10, 0, 0]);
    assert.deepStrictEqual(fit.curve.spans[3]![3], [10, 0, 0]);
    near(fit.analyticPerimeter, 20 * Math.PI);
    assert.equal(fit.minimumRadiusLowerEstimate, 10);
    near(fit.approximationErrorEstimate, 10 * estimateFactor);
    // Handle = radius * w / 3 = 10 * (pi / 2) / 3 along +Z at angle 0.
    near(fit.curve.spans[0]![1][2], (5 * Math.PI) / 3);
  });
  test("translates and bounds curvature of higher harmonics", () => {
    const harmonic = generateSupportCurve64({
      ...ring,
      harmonics: [
        { cosine: 10, sine: 0 },
        { cosine: 3, sine: -4 },
        { cosine: 0.5, sine: 0 },
      ],
    });
    assert.deepStrictEqual(harmonic.curve.spans[0]![0], [13.5, 0, -4]);
    // Radius 10 - 3 * 0.5 = 8.5 less the sampling remainder 3 pi / 16.
    near(harmonic.minimumRadiusLowerEstimate, 8.5 - (3 * Math.PI) / 16);
    // Majorant (1 * 3^4 + 3 * 1) / 2 = 42 times 0.5 = 21, plus 10.
    near(harmonic.approximationErrorEstimate, 31 * estimateFactor);
  });
  test("keeps large representable circles finite", () => {
    const huge: number = 2.5e307;
    const large = generateSupportCurve64({ ...ring, harmonics: [{ cosine: huge, sine: 0 }] });
    near(large.analyticPerimeter / huge, 2 * Math.PI);
    near(large.approximationErrorEstimate / huge, estimateFactor);
    assert.equal(large.minimumRadiusLowerEstimate, huge);
    assert.equal(
      large.curve.spans.every((span) => span.every((point) => point.every(Number.isFinite))),
      true,
    );
  });
  test("takes the fewest spans that keep a stated distance", () => {
    for (const deviation of [1, 1e-2, 1e-6]) {
      const fit = generateSupportCurve64({ ...ring, spans: { deviation } });
      assert.ok(fit.approximationErrorEstimate <= deviation);
      const count: number = fit.curve.spans.length;
      if (count > 3)
        assert.ok(generateSupportCurve64({ ...ring, spans: count - 1 }).approximationErrorEstimate > deviation);
      // The middle of a span lies no farther from the circle than estimated.
      const [a, b, c, d] = fit.curve.spans[0]!;
      const middle = [0, 2].map((k) => (a[k]! + 3 * b[k]! + 3 * c[k]! + d[k]!) / 8);
      assert.ok(Math.abs(Math.hypot(...middle) - 10) <= deviation);
    }
  });
  test("divides exactly one turn among any number of spans", () => {
    for (const spans of [3, 6, 7, 10, 49])
      assert.equal(
        generateSupportCurve64({ ...ring, spans }).curve.phaseIntervals.reduce((sum, width) => sum + width, 0),
        1,
      );
  });
  test("refuses a distance below the rounding of the controls, which grows with the origin", () => {
    const far = (x: number): IAutoMovieGenerateSupportCurve64.IProps["frame"] => ({
      origin: [x, 0, 0], n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1],
    });
    // A coordinate near 1e9 is stored to 1.2e-7, and one near 10 to 1.8e-15.
    for (const [x, deviation] of [[0, 1e-15], [1e9, 1e-7]] as const)
      assert.throws(
        () => generateSupportCurve64({ ...ring, frame: far(x), spans: { deviation } }),
        /deviation lies below the rounding of its controls/,
      );
    assert.ok(generateSupportCurve64({ ...ring, frame: far(0), spans: { deviation: 1e-7 } }).approximationErrorEstimate <= 1e-7);
  });
  test("keeps a distance a little above that rounding along the whole curve", () => {
    // About two hundred spacings of the largest coordinate, 1.2e-7 at 1e9 and 1.8e-15 at 10.
    for (const [x, deviation] of [[1e9, 2.5e-5], [0, 4e-13]] as const) {
      const fit = generateSupportCurve64({
        ...ring, frame: { origin: [x, 0, 0], n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, spans: { deviation },
      });
      assert.ok(fit.approximationErrorEstimate <= deviation);
      for (const span of fit.curve.spans)
        for (const t of [0, 0.2, 0.5, 0.8]) {
          const weights: number[] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
          // Subtracting the centre first rounds nothing.
          const [along, across] = [0, 2].map((axis) =>
            span.reduce((sum, point, k) => sum + weights[k]! * (point[axis]! - (axis === 0 ? x : 0)), 0));
          const miss: number = Math.abs(Math.hypot(along!, across!) - 10);
          assert.ok(miss <= deviation, `${miss} of ${deviation}`);
        }
    }
  });
  test("refuses a control that the frame carries out of binary64", () => {
    assert.throws(
      () =>
        generateSupportCurve64({
          ...ring,
          harmonics: [{ cosine: 1e307, sine: 0 }],
          frame: { origin: [Number.MAX_VALUE, 0, 0], n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] },
        }),
      /controls must remain finite/,
    );
  });
  test("takes any number of harmonics", () => {
    const harmonics = Array.from({ length: 41 }, (_, n) => ({ cosine: n === 0 ? 10 : 0, sine: 0 }));
    // Radius 10 - (40^2 - 1) * 0.006 cos(40 theta) stays above 0.406.
    harmonics[40] = { cosine: 0.006, sine: 0 };
    const fit = generateSupportCurve64({ ...ring, harmonics, spans: 6 });
    assert.ok(fit.minimumRadiusLowerEstimate > 0);
    assert.ok(fit.minimumRadiusLowerEstimate <= 10 - 1599 * 0.006 + 1e-12);
    harmonics[40] = { cosine: 0.0063, sine: 0 };
    assert.throws(() => generateSupportCurve64({ ...ring, harmonics }), /radius remains unresolved/);
  });
  test("lies in an authored plane", () => {
    const level = generateSupportCurve64(ring).curve.spans.flat();
    const upright = generateSupportCurve64({
      ...ring,
      frame: { origin: [1, 2, 3], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    }).curve.spans.flat();
    upright.forEach((point, i) => {
      near(point[0], 1 + level[i]![0]);
      near(point[1], 2 + level[i]![2]);
      near(point[2], 3);
    });
  });
  test("refuses fewer than three spans, broken spans and no distance", () => {
    for (const spans of [2, 4.5, { deviation: 0 }])
      assert.throws(
        () => generateSupportCurve64({ ...ring, spans }),
        /at least three whole spans or a positive deviation/,
      );
  });
  test("refuses a nonpositive or rotated zeroth harmonic", () => {
    assert.throws(
      () => generateSupportCurve64({ ...ring, harmonics: [{ cosine: 0, sine: 0 }] }),
      /positive zeroth cosine/,
    );
    assert.throws(
      () => generateSupportCurve64({ ...ring, harmonics: [{ cosine: 1, sine: 1 }] }),
      /positive zeroth cosine/,
    );
  });
  test("refuses unresolved curvature and overflowing qualifications", () => {
    // Radius 10 - 3 * 5 cos(2 theta) reaches -5.
    assert.throws(
      () =>
        generateSupportCurve64({
          ...ring,
          harmonics: [
            { cosine: 10, sine: 0 },
            { cosine: 0, sine: 0 },
            { cosine: 5, sine: 0 },
          ],
        }),
      /Positive curvature radius remains unresolved/,
    );
    // 2 pi * 4e307 overflows the perimeter.
    assert.throws(
      () => generateSupportCurve64({ ...ring, harmonics: [{ cosine: 4e307, sine: 0 }] }),
      /qualifications must remain finite/,
    );
  });

  test("matches multi-harmonic Fourier points and tangents without per-span frame cloning (NM16)", () => {
    const spanCount: number = 64;
    const harmonics: IAutoMovieGenerateSupportCurve64.IHarmonic[] = Array.from(
      { length: 24 },
      (_: unknown, n: number) => ({
        cosine: n === 0 ? 50 : n === 1 ? 2 : 0.01 / (n * n),
        sine: n === 0 ? 0 : n === 1 ? -1.5 : -0.005 / (n * n),
      }),
    );
    let ownKeyCalls: number = 0;
    const rawFrame: NonNullable<IAutoMovieGenerateSupportCurve64.IProps["frame"]> = {
      origin: [3, -2, 5],
      n: [0, 1, 0],
      u: [1, 0, 0],
      v: [0, 0, 1],
    };
    const trackedFrame = new Proxy(rawFrame, {
      ownKeys(target) {
        ownKeyCalls += 1;
        return Reflect.ownKeys(target);
      },
    });
    const fit = generateSupportCurve64({
      name: "multi-harmonic",
      harmonics,
      spans: spanCount,
      frame: trackedFrame,
    });
    assert.equal(fit.curve.spans.length, spanCount);
    // Check knot positions against direct Fourier evaluation at each grid angle.
    const width: number = (2 * Math.PI) / spanCount;
    for (let i: number = 0; i < spanCount; ++i) {
      const theta: number = width * i;
      const c: number = Math.cos(theta);
      const s: number = Math.sin(theta);
      let h: number = harmonics[0]!.cosine;
      let hp: number = 0;
      for (let n: number = 1; n < harmonics.length; ++n) {
        const cn: number = Math.cos(n * theta);
        const sn: number = Math.sin(n * theta);
        h += harmonics[n]!.cosine * cn + harmonics[n]!.sine * sn;
        hp += n * (-harmonics[n]!.cosine * sn + harmonics[n]!.sine * cn);
      }
      const x: number = rawFrame.origin[0] + (h * c - hp * s);
      const y: number = rawFrame.origin[1];
      const z: number = rawFrame.origin[2] + (h * s + hp * c);
      const knot = fit.curve.spans[i]![0];
      assert.ok(Math.abs(knot[0] - x) <= 1e-11, `x mismatch at ${i}: ${knot[0]} vs ${x}`);
      assert.ok(Math.abs(knot[1] - y) <= 1e-11, `y mismatch at ${i}: ${knot[1]} vs ${y}`);
      assert.ok(Math.abs(knot[2] - z) <= 1e-11, `z mismatch at ${i}: ${knot[2]} vs ${z}`);
    }
    assert.ok(
      ownKeyCalls <= 1,
      `expected frame to be cloned at most once, got ${ownKeyCalls} ownKeys calls`,
    );
  });
});
