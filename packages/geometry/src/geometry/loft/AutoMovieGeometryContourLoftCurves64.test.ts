import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "../../internal/binary64/binary64Operations/powerOfTwo";
import { AutoMovieGeometryContourLoftCurves64 } from "./AutoMovieGeometryContourLoftCurves64";

function makeSquareContour(scale: number, closed: boolean = true): IAutoMovieCubicBezierCurve64 {
  const s: number = 3 * scale;
  const t1: number = scale;
  const t2: number = 2 * scale;
  const spans: AutoMovieCubicBezierControls3[] = [
    [[0, 0, 0], [t1, 0, 0], [t2, 0, 0], [s, 0, 0]],
    [[s, 0, 0], [s, t1, 0], [s, t2, 0], [s, s, 0]],
    [[s, s, 0], [t2, s, 0], [t1, s, 0], [0, s, 0]],
    [[0, s, 0], [0, t2, 0], [0, t1, 0], [0, 0, 0]],
  ];
  return {
    type: "cubicBezier",
    name: "square",
    closed,
    unit: "mm",
    phaseUnit: "turn",
    phaseIntervals: [0.25, 0.25, 0.25, 0.25],
    spans,
  };
}

describe("AutoMovieGeometryContourLoftCurves64", (): void => {
  test("keeps the area decision on the input grid when the cross product leaves range", () => {
    const { hasArea, curve, sample, at } = AutoMovieGeometryContourLoftCurves64;
    for (const h of [powerOfTwo(-600), 1, powerOfTwo(600)]) {
      const tri: AutoMovieVector3Tuple[] = [[0, 0, 0], [h, h, 0], [2 * h, 2 * h, 0]];
      assert.equal(hasArea(tri), false);
      tri[2]![1] += h * powerOfTwo(-50);
      assert.equal(hasArea(tri), true);
      const ring = curve([[0, 0, 0], [h, 0, 0], [h, 0, 0], [h, h, 0], [0, h, 0]]);
      assert.equal(ring.length, 4 * h);
      assert.deepEqual(at(ring, -0.75), [h, 0, 0]);
      assert.deepEqual(sample(ring, 4), [[0, 0, 0], [h, 0, 0], [h, h, 0], [0, h, 0]]);
    }
  });

  test("averages finite samples despite cancellation or an overflowing partial sum", () => {
    const { centroid } = AutoMovieGeometryContourLoftCurves64;
    const x = Number.MAX_VALUE;
    assert.deepEqual(centroid([[x, x, -x], [1, x, -x], [-x, x, x]]), [1 / 3, x, -x / 3]);
    assert.throws(() => centroid([]), RangeError);
  });

  test("keeps a curved boundary within its chord budget without subdividing straight spans", () => {
    const { tessellate, controls } = AutoMovieGeometryContourLoftCurves64;
    const square = makeSquareContour(1);
    const arch: AutoMovieCubicBezierControls3 = [[0, 0, 0], [1, -2, 0], [2, -2, 0], [3, 0, 0]];
    const contour = { ...square, spans: [arch, ...square.spans.slice(1)] };
    for (const n of [8, 16]) {
      // The parabola has vertical chord error 1.5 / n^2 on a uniform
      // grid. Its two Bernstein controls deviate by 2 / n^2.
      const tolerance = 2 / (n * n);
      const knots = tessellate(contour, tolerance);
      assert.ok(knots.length <= n + 3);
      assert.equal(knots.filter((knot) => knot.phase >= 0.25).length, 3);
      const point = (t: number): AutoMovieVector3Tuple => [3 * t, 6 * t * (t - 1) || 0, 0];
      const check = (start: number, end: number, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): void => {
        assert.deepEqual(a, point(start));
        assert.deepEqual(b, point(end));
        const x = b[0] - a[0], y = b[1] - a[1];
        for (const share of [0.25, 0.5, 0.75]) {
          const p = point(start + share * (end - start));
          const cross = (p[0] - a[0]) * y - (p[1] - a[1]) * x;
          assert.ok(cross * cross <= tolerance * tolerance * (x * x + y * y));
        }
      };
      for (const knot of knots) {
        if (knot.phase >= 0.25) continue;
        const leaf = knot.leaf!;
        const net = controls(leaf);
        check(4 * leaf.start, 4 * leaf.end, knot.p, net[3]!);
      }
      let uniform = 0;
      for (const span of contour.spans)
        for (let i = 0; i < n; ++i) {
          ++uniform;
          if (span === arch) check(i / n, (i + 1) / n, point(i / n), point((i + 1) / n));
        }
      assert.ok(uniform > n + 3);
    }
  });

  test("compares chord distance before rounding the projected point", () => {
    for (const h of [0, powerOfTwo(54)]) {
      const net: AutoMovieVector3Tuple[] = [[h, h, 0], [h + 4, h, 0], [h + 12, h + 4, 0], [h + 12, h + 4, 0]];
      const leaf = { net, start: 0, end: 1, depth: 0 };
      // The first control is 16 / sqrt(160) from the chord. The inner Bernstein weights add
      // up to at most 3/4, so that share of it bounds the curve.
      const bound = (0.75 * 16) / Math.sqrt(160);
      const { partition } = AutoMovieGeometryContourLoftCurves64;
      assert.throws(() => partition(leaf, bound * (1 - 1e-12), 1), /budget/);
      assert.deepEqual(partition(leaf, bound * (1 + 1e-12), 1), [leaf]);
    }
  });

  test("bounds binary ancestry and refuses malformed leaf paths and chord limits", () => {
    const { controls, partition, tessellate } = AutoMovieGeometryContourLoftCurves64;
    const source = makeSquareContour(1);
    // A frozen leaf throws at any write, so both reads rebuild the net and store nothing.
    const leaf = Object.freeze({ original: source.spans[0]!, start: 0, end: 1, depth: 30, path: powerOfTwo(30) - 1 });
    const net = controls(leaf);
    assert.equal(net[0]![0], 3 - 3 / powerOfTwo(30));
    assert.deepEqual(controls(leaf), net);
    for (const invalid of [{ depth: 31 }, { depth: 1.5 }, { path: 0.5 }, { path: powerOfTwo(30) }]) {
      const bad = { ...leaf, ...invalid };
      assert.throws(() => controls(bad));
      assert.throws(() => partition(bad, 0.125));
    }
    for (const limit of [-0.125, Infinity]) {
      assert.throws(() => partition(leaf, limit));
      assert.throws(() => tessellate(source, limit));
    }
  });

  test("rejects impossible sample sizes and phases before reading a contour", () => {
    const { curve, sample } = AutoMovieGeometryContourLoftCurves64;
    const square = curve([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]);
    for (const count of [0.5, -1, Infinity, powerOfTwo(32)])
      assert.throws(() => sample(square, count), RangeError);
    for (const offset of [-Infinity, Infinity])
      assert.throws(() => sample(square, 4, offset), RangeError);
    for (const offset of [-3.25, powerOfTwo(53), 3.25])
      assert.deepEqual(sample(square, 4, offset), sample(square, 4, offset % 1));
  });

  test("indexes, samples, centres, partitions, tessellates and orients closed contours across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const squarePts: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [scale, 0, 0],
        [scale, scale, 0],
        [0, scale, 0],
      ];
      const c = AutoMovieGeometryContourLoftCurves64.curve(squarePts);
      assert.ok(Math.abs(c.length - 4 * scale) <= 1e-11 * scale);

      // Periodic arc-length evaluation including wrapped negative and >1 phases
      const mid = AutoMovieGeometryContourLoftCurves64.at(c, 0.125);
      const wrapped = AutoMovieGeometryContourLoftCurves64.at(c, 1.125);
      assert.ok(Math.abs(mid[0] - 0.5 * scale) <= 1e-11 * scale && Math.abs(mid[1]) <= 1e-11 * scale);
      assert.deepEqual(mid, wrapped);

      // Uniform arc-length sampling & centroid
      const sampled = AutoMovieGeometryContourLoftCurves64.sample(c, 4, 0);
      assert.equal(sampled.length, 4);
      const center = AutoMovieGeometryContourLoftCurves64.centroid(sampled);
      assert.ok(Math.abs(center[0] - 0.5 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(center[1] - 0.5 * scale) <= 1e-11 * scale);

      // Area test: planar square has area; collinear/under-sized sets do not
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea(squarePts), true);
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea([[0, 0, 0], [scale, 0, 0], [2 * scale, 0, 0]]), false);
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea([[0, 0, 0], [scale, 0, 0]]), false);

      // Exterior rotation starts at point farthest from the arc-length centroid
      const slitPts: AutoMovieVector3Tuple[] = [
        [0.1 * scale, 0, 0],
        [2 * scale, 0, 0],
        [0, scale, 0],
        [-scale, -scale, 0],
      ];
      const rotated = AutoMovieGeometryContourLoftCurves64.exterior(slitPts);
      assert.equal(rotated.length, slitPts.length);
      assert.deepEqual(rotated[0], [2 * scale, 0, 0]);

      // Tessellation, leaf controls materialization and chord partitioning
      const contour = makeSquareContour(scale);
      const knots = AutoMovieGeometryContourLoftCurves64.tessellate(contour, 0.1 * scale);
      assert.equal(knots.length, 4);
      const rebuilt = AutoMovieGeometryContourLoftCurves64.controls({
        original: contour.spans[0]!,
        path: 1,
        start: 0.125,
        end: 0.25,
        depth: 1,
      });
      assert.equal(rebuilt.length, 4);
      assert.ok(Math.abs(rebuilt[0]![0] - 1.5 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(rebuilt[3]![0] - 3 * scale) <= 1e-11 * scale);

      const curvedLeaf = {
        net: [[0, 0, 0], [scale, scale, 0], [2 * scale, scale, 0], [3 * scale, 0, 0]] as AutoMovieVector3Tuple[],
        start: 0,
        end: 1,
        depth: 0,
      };
      const parts = AutoMovieGeometryContourLoftCurves64.partition(curvedLeaf, 0.05 * scale);
      assert.ok(parts.length >= 2);
      assert.equal(parts[0]!.start, 0);
      assert.equal(parts.at(-1)!.end, 1);
    }

    // Refusals: missing restriction, no tolerance, open contour
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.controls({ start: 0, end: 1, depth: 0 }),
    );
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.partition(
        { net: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], start: 0, end: 1, depth: 0 },
        0,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.tessellate(makeSquareContour(1, false), 0.1),
    );
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.tessellate(makeSquareContour(1, true), 0),
    );
  });

  test("forwards exact leaf subdivision budget L vs L-1 and separates geometric zero-area hull from budget exhaustion (#8181)", (): void => {
    const reversingRim: IAutoMovieCubicBezierCurve64 = {
      type: "cubicBezier",
      name: "reversing-rim",
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [0.5, 0.5],
      spans: [
        [[0, 0, 0], [4, 1, 0], [-1, 1, 0], [3, 0, 0]],
        [[3, 0, 0], [-1, -1, 0], [4, -1, 0], [0, 0, 0]],
      ],
    };
    const exactKnots = AutoMovieGeometryContourLoftCurves64.tessellate(reversingRim, 0.25);
    const L: number = exactKnots.length;
    assert.ok(L >= 8);
    assert.equal(AutoMovieGeometryContourLoftCurves64.tessellate(reversingRim, 0.25, L).length, L);
    assert.throws(
      () => AutoMovieGeometryContourLoftCurves64.tessellate(reversingRim, 0.25, L - 1),
      /leaf subdivision budget/,
    );
    const span0Pieces = AutoMovieGeometryContourLoftCurves64.partition(
      { original: reversingRim.spans[0]!, path: 0, start: 0, end: 0.5, depth: 0 },
      0.25,
    );
    assert.equal(
      AutoMovieGeometryContourLoftCurves64.partition(
        { original: reversingRim.spans[0]!, path: 0, start: 0, end: 0.5, depth: 0 },
        0.25,
        span0Pieces.length,
      ).length,
      span0Pieces.length,
    );
    assert.throws(
      () =>
        AutoMovieGeometryContourLoftCurves64.partition(
          { original: reversingRim.spans[0]!, path: 0, start: 0, end: 0.5, depth: 0 },
          0.25,
          span0Pieces.length - 1,
        ),
      /leaf subdivision budget/,
    );
  });

  test("bounds binary-search at, O(n+count) monotonic sample sweep, early-exit hasArea, adaptive partition/tessellate residuals and edit/undo parity", (): void => {
    const makePolygon = (n: number, radius: number, shift: number = 0): AutoMovieVector3Tuple[] =>
      Array.from({ length: n }, (_, i: number): AutoMovieVector3Tuple => {
        const angle: number = (2 * Math.PI * i) / n;
        return [shift + radius * Math.cos(angle), shift + radius * Math.sin(angle), 0];
      });

    for (const n of [64, 128] as const) {
      const pts = makePolygon(n, 10);
      let curvePointReads: number = 0;
      const countedPts = new Proxy(pts, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++curvePointReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const built = AutoMovieGeometryContourLoftCurves64.curve(countedPts);
      assert.equal(curvePointReads, 2 * n);
      curvePointReads = 0;
      AutoMovieGeometryContourLoftCurves64.centroid(countedPts);
      assert.ok(curvePointReads <= n);
      curvePointReads = 0;
      AutoMovieGeometryContourLoftCurves64.exterior(countedPts);
      assert.ok(curvePointReads <= 4 * n + 2 * 64);

      let cumReads: number = 0;
      const countedCum = new Proxy(built.cumulative, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++cumReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const countedCurve = { ...built, cumulative: countedCum };

      // Single at() uses O(log n) binary search, handles negative phase and matches wrapped phase.
      cumReads = 0;
      const negPt = AutoMovieGeometryContourLoftCurves64.at(countedCurve, -0.125);
      const posPt = AutoMovieGeometryContourLoftCurves64.at(built, 0.875);
      assert.deepEqual(negPt, posPt);
      assert.ok(cumReads <= Math.ceil(Math.log2(n)) + 4, `n=${n}: at reads=${cumReads}`);

      // sample() sweeps monotonically in O(n + count) with non-zero offset wrapping once and bit-exact parity with at().
      const count: number = n;
      const offset: number = 0.37;
      cumReads = 0;
      const sampled = AutoMovieGeometryContourLoftCurves64.sample(countedCurve, count, offset);
      assert.equal(sampled.length, count);
      for (let i: number = 0; i < count; ++i) {
        assert.deepEqual(sampled[i], AutoMovieGeometryContourLoftCurves64.at(built, i / count + offset));
      }
      // Monotonic sweep reads <= 3 * count + n + log2(n) vs count * (log2(n) + 3) binary searches.
      assert.ok(
        cumReads <= 3 * count + n + Math.ceil(Math.log2(n)) + 4,
        `n=${n}: sample reads=${cumReads}`,
      );
      cumReads = 0;
      for (let i = 0; i < count; ++i)
        AutoMovieGeometryContourLoftCurves64.at(countedCurve, i / count + offset);
      assert.ok(cumReads > 3 * count + n + Math.ceil(Math.log2(n)) + 4);
      assert.deepEqual(AutoMovieGeometryContourLoftCurves64.sample(built, 0, 0), []);

      // hasArea exits immediately once the first non-collinear point is seen.
      let areaReads: number = 0;
      const areaProxy = new Proxy(pts, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++areaReads;
          return Reflect.get(target, key, receiver);
        },
      });
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea(areaProxy), true);
      assert.ok(areaReads <= 10, `n=${n}: early-exit hasArea reads=${areaReads}`);
    }

    // Degenerate zero-perimeter loop, deterministic exterior tie-breaking, and large-offset centroid.
    const zeroLoop = AutoMovieGeometryContourLoftCurves64.curve([[1, 2, 3], [1, 2, 3], [1, 2, 3]]);
    assert.equal(zeroLoop.length, 0);
    assert.deepEqual(AutoMovieGeometryContourLoftCurves64.at(zeroLoop, 0.5), [1, 2, 3]);
    const tieSquare: AutoMovieVector3Tuple[] = [[1, 1, 0], [-1, 1, 0], [-1, -1, 0], [1, -1, 0]];
    assert.deepEqual(AutoMovieGeometryContourLoftCurves64.exterior(tieSquare), tieSquare);
    const bigCenter = AutoMovieGeometryContourLoftCurves64.centroid(makePolygon(16, 1, 1e6));
    assert.ok(Math.abs(bigCenter[0] - 1e6) < 1e-9 && Math.abs(bigCenter[1] - 1e6) < 1e-9);

    // controls: a depth-20 rebuild repeats its values and leaves its frozen leaf unchanged.
    const span: AutoMovieCubicBezierControls3 = [[0, 0, 0], [1, 2, 0], [2, 2, 0], [3, 0, 0]];
    const deepLeaf = Object.freeze({ original: span, path: 0b10101010101010101010, start: 0, end: 1, depth: 20 });
    const deepNet = AutoMovieGeometryContourLoftCurves64.controls(deepLeaf);
    assert.equal(deepNet.length, 4);
    assert.deepEqual(AutoMovieGeometryContourLoftCurves64.controls(deepLeaf), deepNet);

    // partition & tessellate: chord-to-curve residual <= toleranceMm and edit/undo parity.
    const tol: number = 0.02;
    const pieces = AutoMovieGeometryContourLoftCurves64.partition(
      { original: span, path: 0, start: 0, end: 1, depth: 0 },
      tol,
    );
    const evalCubic = (c: readonly AutoMovieVector3Tuple[], t: number): AutoMovieVector3Tuple => {
      const u: number = 1 - t;
      return [0, 1, 2].map(
        (a: number): number =>
          u * u * u * c[0]![a]! +
          3 * u * u * t * c[1]![a]! +
          3 * u * t * t * c[2]![a]! +
          t * t * t * c[3]![a]!,
      ) as AutoMovieVector3Tuple;
    };
    for (const piece of pieces) {
      const net = AutoMovieGeometryContourLoftCurves64.controls(piece);
      const a = net[0]!;
      const b = net[3]!;
      const dx: number = b[0] - a[0], dy: number = b[1] - a[1], dz: number = b[2] - a[2];
      const lenSq: number = dx * dx + dy * dy + dz * dz;
      for (const s of [0.25, 0.5, 0.75]) {
        const p = evalCubic(net, s);
        const proj: number = lenSq > 0
          ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / lenSq))
          : 0;
        const dist: number = Math.hypot(
          p[0] - (a[0] + proj * dx),
          p[1] - (a[1] + proj * dy),
          p[2] - (a[2] + proj * dz),
        );
        assert.ok(dist <= tol + 1e-12, `residual ${dist} > ${tol}`);
      }
    }
    // Edit -> undo parity on curve + sample.
    const basePts = makePolygon(16, 5);
    const baseSampled = AutoMovieGeometryContourLoftCurves64.sample(
      AutoMovieGeometryContourLoftCurves64.curve(basePts),
      16,
      0.25,
    );
    const editedPts = basePts.map((p, i): AutoMovieVector3Tuple => (i === 0 ? [p[0] + 2, p[1], p[2]] : p));
    const editedSampled = AutoMovieGeometryContourLoftCurves64.sample(
      AutoMovieGeometryContourLoftCurves64.curve(editedPts),
      16,
      0.25,
    );
    assert.notDeepEqual(editedSampled, baseSampled);
    const restoredSampled = AutoMovieGeometryContourLoftCurves64.sample(
      AutoMovieGeometryContourLoftCurves64.curve(basePts),
      16,
      0.25,
    );
    assert.deepEqual(restoredSampled, baseSampled);
  });
});
