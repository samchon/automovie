import type {
  IAutoMovieColor,
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieJacobianCofactor,
  IAutoMovieMesh,
  IAutoMovieResult,
  IAutoMovieRootSearch,
  IAutoMovieSubjectBox,
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieGeometryMath } from "./AutoMovieGeometryMath";
import type { IAutoMovieMeasureQuadraticState } from "./IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticConicProgram } from "./IAutoMovieQuadraticConicProgram";
import type { IAutoMovieQuadraticState } from "./IAutoMovieQuadraticState";
import type { IAutoMovieSolveQuadraticProgram } from "./IAutoMovieSolveQuadraticProgram";

describe("AutoMovieGeometryMath", (): void => {
  test("one byte table replaces repeated transfer powers across mixed swatches", () => {
    let powers = 0;
    const transfer = (byte: number) => {
      const value = byte / 255;
      if (value <= 0.04045) return value / 12.92;
      ++powers;
      return AutoMovieGeometryMath.pow((value + 0.055) / 1.055, 2.4);
    };
    const table = Array.from({ length: 256 }, (_, i) => transfer(i));
    const setup = powers;
    assert.equal(setup, 245);
    for (const n of [256, 512]) {
      powers = 0;
      for (let i = 0; i < n; ++i) {
        const bytes = [i % 256, (i * 17 + 1) % 256, 255 - i % 256];
        const hex = "#" + bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
        const { r, g, b } = AutoMovieGeometryMath.srgbHexToLinearColor(hex);
        const direct = bytes.map(transfer);
        assert.deepEqual([r, g, b], direct);
        assert.deepEqual(bytes.map((byte) => table[byte]), direct);
      }
      assert.equal(powers, setup * 3 * n / 256);
    }
  });

  test("equality solves use a single symbolic and numeric factor for every bound", () => {
    const input = {
      diagonal: [2, 2], linear: [0, 0],
      rows: [{ indices: [0, 1], weights: [1, 1], lower: 0, upper: 0 }],
    };
    // The symbolic binding snapshots both CSC index arrays. A new numeric
    // factor copies its five upper-triangle entries, including three pivots.
    const indices = vi.spyOn(Int32Array.prototype, "slice");
    const values = vi.spyOn(Float64Array.prototype, "slice");
    try {
      const solve = AutoMovieGeometryMath.prepareEqualityQuadraticProgram(input);
      const symbols = () => indices.mock.calls.filter(args => args.length === 0).length;
      const factors = () => values.mock.results.filter(
        result => result.type === "return" && result.value.length === 5,
      ).length;
      assert.equal(symbols(), 2);
      assert.equal(factors(), 1);
      for (const bound of [4, 10, -2, 4]) {
        indices.mockClear();
        values.mockClear();
        const result = solve([bound]);
        assert.equal(symbols(), 0);
        assert.equal(factors(), 0);
        assert.equal(result.status, 1);
        assert.ok(result.primal.every(x => Math.abs(x - bound / 2) <= 1e-7));
        assert.deepEqual(result, AutoMovieGeometryMath.prepareEqualityQuadraticProgram(input)([bound]));
      }
    } finally {
      values.mockRestore();
      indices.mockRestore();
    }
  });

  test("norm scales long sequences and propagates an indeterminate component", () => {
    for (const length of [0, 1, 2, 3, 4, 5, 10]) {
      const values: number[] = new Array<number>(length).fill(0);
      assert.equal(AutoMovieGeometryMath.norm(values), 0);
      if (length === 0) continue;
      values[length - 1] = Number.NaN;
      assert.equal(AutoMovieGeometryMath.norm(values), Number.NaN);
      if (length < 2) continue;
      for (const scale of [1e-200, 1, 1e200]) {
        values[0] = 3 * scale;
        values[length - 1] = -4 * scale;
        assert.ok(Math.abs(AutoMovieGeometryMath.norm(values) / scale - 5) < 2e-15);
      }
    }
  });

  test("log1p keeps tiny increments, signed zero and the domain boundary", () => {
    for (const x of [-0, 0, Number.MIN_VALUE, -1e-30, 1e-30])
      assert.equal(AutoMovieGeometryMath.log1p(x), x);
    assert.equal(AutoMovieGeometryMath.log1p(1), Math.LN2);
    assert.equal(AutoMovieGeometryMath.log1p(-1), -Infinity);
    assert.equal(AutoMovieGeometryMath.log1p(-2), Number.NaN);
    assert.equal(AutoMovieGeometryMath.log1p(Infinity), Infinity);
    assert.equal(AutoMovieGeometryMath.log1p(Number.MAX_VALUE), 709.782712893384);
  });

  test("verifies scalar arithmetic, binary64 inspection, seeds, Bessel I0 and color transfer", (): void => {
    // clamp / clampUnitInterval / midpoint / roundToThousandths
    assert.equal(AutoMovieGeometryMath.clamp(-5, -2, 3), -2);
    assert.equal(AutoMovieGeometryMath.clamp(1.25, -2, 3), 1.25);
    assert.equal(AutoMovieGeometryMath.clamp(9, -2, 3), 3);
    assert.equal(AutoMovieGeometryMath.clampUnitInterval(-0.1), 0);
    assert.equal(AutoMovieGeometryMath.clampUnitInterval(0.35), 0.35);
    assert.equal(AutoMovieGeometryMath.clampUnitInterval(1.5), 1);
    assert.equal(AutoMovieGeometryMath.midpoint(-1e308, 1e308), 0);
    assert.equal(AutoMovieGeometryMath.midpoint(2, 6), 4);
    assert.equal(AutoMovieGeometryMath.midpoint(1e308, 1e308), 1e308);
    assert.equal(AutoMovieGeometryMath.hypot(1, -1, 1, -1), 2);
    assert.equal(AutoMovieGeometryMath.hypot(Number.MIN_VALUE, 0), Number.MIN_VALUE);
    assert.equal(AutoMovieGeometryMath.hypot(Number.NaN, 0, 1, Infinity), Infinity);
    assert.equal(AutoMovieGeometryMath.roundToThousandths(1.2346), 1.235);
    assert.equal(AutoMovieGeometryMath.roundToThousandths(1e308), 1e308);

    // radians / degrees / wrapDegrees / shortestDegrees / positiveModulo / addPositiveModulo / periodicWidth
    assert.ok(Math.abs(AutoMovieGeometryMath.radians(180) - Math.PI) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.degrees(Math.PI) - 180) <= 1e-12);
    assert.equal(AutoMovieGeometryMath.wrapDegrees(180), -180);
    assert.equal(AutoMovieGeometryMath.wrapDegrees(330), -30);
    assert.equal(AutoMovieGeometryMath.wrapDegrees(360), 0);
    assert.equal(AutoMovieGeometryMath.shortestDegrees(-180), 180);
    assert.equal(AutoMovieGeometryMath.shortestDegrees(270), -90);
    assert.equal(AutoMovieGeometryMath.shortestDegrees(-270), 90);
    assert.ok(Object.is(AutoMovieGeometryMath.positiveModulo(-0, 10), 0));
    assert.equal(AutoMovieGeometryMath.positiveModulo(-3, 10), 7);
    assert.equal(AutoMovieGeometryMath.addPositiveModulo(2.25, 0, 10), 2.25);
    assert.equal(AutoMovieGeometryMath.addPositiveModulo(8, 5, 10), 3);
    const knots: readonly number[] = [0.2, 0.7, 1.5];
    assert.ok(Math.abs(AutoMovieGeometryMath.periodicWidth(knots, 3, 2, 0) - 0.5) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.periodicWidth(knots, 3, 2, 2) - 0.7) <= 1e-15);

    // binary64 inspection and adjacentFloat64
    assert.equal(AutoMovieGeometryMath.overflowsBinary64(Infinity), true);
    assert.equal(AutoMovieGeometryMath.overflowsBinary64(-Infinity), true);
    assert.equal(AutoMovieGeometryMath.overflowsBinary64(1e308), false);
    assert.equal(AutoMovieGeometryMath.fitsBinary64Product(1e200, 1e200), false);
    assert.equal(AutoMovieGeometryMath.fitsBinary64Product(1e100, 1e100), true);
    assert.deepEqual(AutoMovieGeometryMath.decomposeFiniteBinary64(0), {
      significand: 0n,
      exponent: -1074,
    });
    const dec = AutoMovieGeometryMath.decomposeFiniteBinary64(-6);
    assert.equal(
      Number(dec.significand) * AutoMovieGeometryMath.pow(2, dec.exponent),
      -6,
    );
    assert.equal(AutoMovieGeometryMath.adjacentFloat64(0, true), Number.MIN_VALUE);
    assert.equal(AutoMovieGeometryMath.adjacentFloat64(0, false), -Number.MIN_VALUE);
    assert.ok(AutoMovieGeometryMath.adjacentFloat64(1, true) > 1);
    assert.ok(AutoMovieGeometryMath.adjacentFloat64(1, false) < 1);
    assert.throws((): number => AutoMovieGeometryMath.adjacentFloat64(Infinity, true));
    assert.throws((): number => AutoMovieGeometryMath.adjacentFloat64(Number.MAX_VALUE, true));

    // mixSeed / seededValue / kaiserBesselI0 / createMeshEdgeKey / sRGB transfer
    const m1: number = AutoMovieGeometryMath.mixSeed(11, 22);
    const m2: number = AutoMovieGeometryMath.mixSeed(11, 23);
    assert.notEqual(m1, m2);
    const s1: number = AutoMovieGeometryMath.seededValue(1, 2, 3);
    const s2: number = AutoMovieGeometryMath.seededValue(1, 2, 4);
    assert.ok(s1 >= 0 && s1 < 1 && s2 >= 0 && s2 < 1 && s1 !== s2);
    assert.equal(AutoMovieGeometryMath.kaiserBesselI0(0), 1);
    assert.ok(Math.abs(AutoMovieGeometryMath.kaiserBesselI0(1) - 1.2660658777520084) <= 1e-13);
    assert.equal(
      AutoMovieGeometryMath.kaiserBesselI0(-3),
      AutoMovieGeometryMath.kaiserBesselI0(3),
    );

    const smallKey = AutoMovieGeometryMath.createMeshEdgeKey(100);
    assert.equal(smallKey(3, 7), 307);
    assert.notEqual(smallKey(3, 7), smallKey(7, 3));
    const largeKey = AutoMovieGeometryMath.createMeshEdgeKey(100_000_000);
    assert.equal(typeof largeKey(1, 2), "string");
    assert.throws(() => AutoMovieGeometryMath.createMeshEdgeKey(-1));

    const hex: string = AutoMovieGeometryMath.linearColorToSrgbHex({
      r: 0.25,
      g: 0.5,
      b: 0.75,
    });
    const roundTrip: IAutoMovieColor = AutoMovieGeometryMath.srgbHexToLinearColor(hex);
    assert.ok(Math.abs(roundTrip.r - 0.25) < 0.01);
    assert.ok(Math.abs(roundTrip.g - 0.5) < 0.01);
    assert.ok(Math.abs(roundTrip.b - 0.75) < 0.01);
  });

  test("verifies deterministic binary64 elementary functions across quadrants and scales", (): void => {
    const pi: number = Math.PI;
    assert.ok(Math.abs(AutoMovieGeometryMath.sin(0)) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.cos(0) - 1) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.sin(pi / 6) - 0.5) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.cos(pi / 3) - 0.5) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.tan(pi / 4) - 1) <= 1e-14);
    assert.ok(Math.abs(AutoMovieGeometryMath.asin(0.5) - pi / 6) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.acos(0.5) - pi / 3) <= 1e-15);
    assert.ok(Number.isNaN(AutoMovieGeometryMath.asin(2)));
    assert.ok(Number.isNaN(AutoMovieGeometryMath.acos(-2)));
    assert.ok(Math.abs(AutoMovieGeometryMath.atan2(1, 1) - pi / 4) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.atan2(-1, -1) + (3 * pi) / 4) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.exp(0) - 1) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.log(AutoMovieGeometryMath.exp(2.5)) - 2.5) <= 1e-14);
    assert.ok(Number.isNaN(AutoMovieGeometryMath.log(-1)));
    assert.ok(Math.abs(AutoMovieGeometryMath.pow(3, 4) - 81) <= 1e-14);
    assert.ok(Math.abs(AutoMovieGeometryMath.pow(9, 0.5) - 3) <= 1e-14);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(3, 4) - 5) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(2, 3, 6) - 7) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(1e200, 1e200) - Math.SQRT2 * 1e200) <= 1e186);
  });

  test("verifies bracketed search methods and refusals across unrelated scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const target: number = 0.37 * scale;
      const tol: number = 1e-9 * scale;
      const step: number = AutoMovieGeometryMath.bracketedBisection(
        (x: number): boolean => x < target,
        0,
        scale,
        tol,
      );
      assert.ok(step >= target && step - target <= tol);

      const minRes = AutoMovieGeometryMath.bracketedMinimum(
        (x: number): number => (x - target) * (x - target) + 3,
        0,
        scale,
        tol,
      );
      assert.ok(Math.abs(minRes.at - target) <= 1e-6 * scale);
      assert.ok(Math.abs(minRes.value - 3) <= 1e-11 * scale * scale + 1e-12);

      const root: number = AutoMovieGeometryMath.bracketedRoot(
        (x: number): number => x * x * x - target * target * target,
        0,
        scale,
        tol,
      );
      assert.ok(Math.abs(root - target) <= tol * 2);

      const searchOk: IAutoMovieRootSearch.ILimitedResult =
        AutoMovieGeometryMath.bracketedRootSearch(
          (x: number): number | null => x - target,
          0,
          scale,
          tol,
        );
      assert.equal(searchOk.success, true);

      const crossing = AutoMovieGeometryMath.bracketedCrossing({
        f: (x: number): number => x - target,
        past: (v: number): boolean => v > 0,
        low: 0,
        high: scale,
        tolerance: tol,
      });
      assert.ok(crossing.low <= target && crossing.high >= target);
      assert.ok(crossing.high - crossing.low <= tol);

      const checked = AutoMovieGeometryMath.checkedCrossing<IAutoMovieError>({
        f: (x: number): IAutoMovieResult<number, IAutoMovieError, null> => ({
          success: true,
          value: x - target,
        }),
        past: (v: number): boolean => v > 0,
        low: 0,
        high: scale,
        tolerance: tol,
      });
      assert.equal(checked.success, true);
      if (checked.success) {
        assert.ok(checked.value.low <= target && checked.value.high >= target);
        assert.ok(checked.value.high - checked.value.low <= tol);
      }
    }

    // Refusal and no-value paths
    assert.throws((): number => AutoMovieGeometryMath.bracketedBisection(() => true, 0, 1, 0));
    assert.throws((): number => AutoMovieGeometryMath.bracketedBisection(() => true, 0, 1, Number.NaN));
    assert.throws(() => AutoMovieGeometryMath.bracketedMinimum((x: number): number => x, 0, 1, 0));
    assert.throws(() => AutoMovieGeometryMath.bracketedMinimum((x: number): number => x, 0, 1, Number.NaN));
    assert.throws((): number => AutoMovieGeometryMath.bracketedRoot((x: number): number => x + 2, 0, 1, 1e-6));
    const missing = AutoMovieGeometryMath.bracketedRootSearch(
      (x: number): number | null => (x === 0 ? -1 : x === 1 ? 1 : null),
      0,
      1,
      1e-6,
    );
    assert.equal(missing.success, false);
    const failedChecked = AutoMovieGeometryMath.checkedCrossing<IAutoMovieError>({
      f: (): IAutoMovieResult<number, IAutoMovieError, null> => ({
        success: false,
        value: null,
        errors: [
          {
            domain: "constraint",
            kind: "coverage",
            severity: "error",
            path: "$input.f",
            value: null,
            expected: "reading",
            reason: "missing sample",
            fix: "provide sample",
          },
        ],
      }),
      past: (v: number): boolean => v > 0,
      low: 0,
      high: 1,
      tolerance: 1e-6,
    });
    assert.equal(failedChecked.success, false);
  });

  test("verifies geometry, hull, Delaunay, Jacobian, Hermite and dense linear solvers", (): void => {
    // orient2d, prepareConvexHull2D, preparePointInHull
    assert.ok(AutoMovieGeometryMath.orient2d([0, 0], [1, 0], [0, 1]) > 0);
    assert.ok(AutoMovieGeometryMath.orient2d([0, 0], [0, 1], [1, 0]) < 0);
    assert.equal(AutoMovieGeometryMath.orient2d([0, 0], [2, 2], [5, 5]), 0);

    const hullOf = AutoMovieGeometryMath.prepareConvexHull2D();
    const hull: IAutoMovieVector3[] = hullOf([
      { x: 0, y: 5, z: 0 },
      { x: 4, y: -2, z: 0 },
      { x: 4, y: 1, z: 3 },
      { x: 0, y: 0, z: 3 },
      { x: 2, y: 9, z: 1.5 },
      { x: 0, y: 1, z: 0 },
    ]);
    assert.equal(hull.length, 4);
    const inside = AutoMovieGeometryMath.preparePointInHull(hull);
    assert.equal(inside({ x: 2, y: 0, z: 1.5 }), true);
    assert.equal(inside({ x: 0, y: 0, z: 0 }), true);
    assert.equal(inside({ x: 5, y: 0, z: 1.5 }), false);
    assert.equal(AutoMovieGeometryMath.preparePointInHull(hull.slice(0, 2))({ x: 0, y: 0, z: 0 }), false);

    // Delaunay volume and neighbours
    const tetPoints: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 0, y: 3, z: 0 },
      { x: 0, y: 0, z: 4 },
    ];
    assert.equal(AutoMovieGeometryMath.delaunayVolume(tetPoints, [0, 1, 2, 3]), 24);
    const tetMesh: IAutoMovieTetrahedralizedMesh =
      AutoMovieGeometryMath.tetrahedralizeDelaunay(tetPoints);
    assert.deepEqual(AutoMovieGeometryMath.delaunayNeighbours(tetMesh, 4), [
      [1, 2, 3],
      [0, 2, 3],
      [0, 1, 3],
      [0, 1, 2],
    ]);

    // prepareTransformedBoxBounds
    const boxReader = AutoMovieGeometryMath.prepareTransformedBoxBounds({
      min: { x: -1, y: -2, z: -3 },
      max: { x: 2, y: 4, z: 6 },
    });
    // Reflection on X (-2), scale Y (+3), scale Z (+1), translation (10, -5, 2)
    const boxOut: IAutoMovieSubjectBox = boxReader([
      -2, 0, 0, 0,
      0, 3, 0, 0,
      0, 0, 1, 0,
      10, -5, 2, 1,
    ]);
    assert.deepEqual(boxOut, {
      min: { x: 6, y: -11, z: -1 },
      max: { x: 12, y: 7, z: 8 },
    });

    // prepareCubicHermiteValue
    const hermiteEval = AutoMovieGeometryMath.prepareCubicHermiteValue(2, 1.5, 5, 1.5, 2);
    assert.equal(hermiteEval(0), 2);
    assert.equal(hermiteEval(1), 5);
    assert.ok(Math.abs(hermiteEval(0.5) - 3.5) <= 1e-12);

    // cofactorJacobian
    const cof: IAutoMovieJacobianCofactor = AutoMovieGeometryMath.cofactorJacobian([
      2, 0, 0,
      0, 3, 0,
      0, 0, 5,
    ]);
    assert.equal(cof.determinant, 30);
    assert.deepEqual(cof.matrix, [15, 0, 0, 0, 10, 0, 0, 0, 6]);
    assert.throws(() => AutoMovieGeometryMath.cofactorJacobian([1, 0, 0, 0]));
    assert.throws(() => AutoMovieGeometryMath.cofactorJacobian([-1, 0, 0, 0, 1, 0, 0, 0, 1]));

    // solveLinearSystem / prepareLinearSystem / prepareLinearSystemPair
    const matrix: readonly (readonly number[])[] = [
      [2, 1, -1],
      [-3, -1, 2],
      [-2, 1, 2],
    ];
    const rhs: readonly number[] = [8, -11, -3];
    const direct: number[] | null = AutoMovieGeometryMath.solveLinearSystem(matrix, rhs);
    assert.ok(direct !== null);
    assert.ok(Math.abs(direct[0]! - 2) <= 1e-12);
    assert.ok(Math.abs(direct[1]! - 3) <= 1e-12);
    assert.ok(Math.abs(direct[2]! + 1) <= 1e-12);

    const solver = AutoMovieGeometryMath.prepareLinearSystem(matrix);
    assert.ok(solver !== null);
    assert.deepEqual(solver(rhs), direct);

    const pair = AutoMovieGeometryMath.prepareLinearSystemPair(matrix);
    assert.ok(pair !== null);
    assert.deepEqual(pair.solve(rhs), direct);
    const transRhs: readonly number[] = [1, 2, 3];
    const y: number[] = pair.solveTransposed(transRhs);
    for (let c: number = 0; c < 3; ++c) {
      const check: number =
        matrix[0]![c]! * y[0]! + matrix[1]![c]! * y[1]! + matrix[2]![c]! * y[2]!;
      assert.ok(Math.abs(check - transRhs[c]!) <= 1e-12);
    }
    const singular: readonly (readonly number[])[] = [
      [1, 2],
      [2, 4],
    ];
    assert.equal(AutoMovieGeometryMath.solveLinearSystem(singular, [1, 2]), null);
    assert.equal(AutoMovieGeometryMath.prepareLinearSystem(singular), null);
    assert.equal(AutoMovieGeometryMath.prepareLinearSystemPair(singular), null);
  });

  test("verifies quadratic program admission, assembly, conic expansion, equilibration, ordering, memory and state measurement", (): void => {
    const qpInput: IAutoMovieSolveQuadraticProgram.IInput = {
      diagonal: [2, 4],
      linear: [-2, -4],
      rows: [
        { indices: [0, 1], weights: [1, 1], lower: 1, upper: 1 },
        { indices: [0], weights: [1], lower: 0, upper: 5 },
        { indices: [1], weights: [1], lower: null, upper: 4 },
      ],
    };
    AutoMovieGeometryMath.admitQuadraticProgram(qpInput);
    assert.throws(() =>
      AutoMovieGeometryMath.admitQuadraticProgram({
        ...qpInput,
        diagonal: [Number.NaN, 1],
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryMath.admitQuadraticProgram({
        ...qpInput,
        rows: [{ indices: [0.5], weights: [1], lower: 0, upper: 1 }],
      }),
    );

    const sparse = AutoMovieGeometryMath.assembleQuadraticProgram(qpInput);
    assert.deepEqual(sparse.columns, [0, 2, 4]);
    assert.equal(sparse.lower[2], -1e30);

    const conic: IAutoMovieQuadraticConicProgram =
      AutoMovieGeometryMath.createQuadraticConicProgram(sparse);
    assert.equal(conic.n, 2);
    assert.equal(conic.equalities, 1);
    assert.equal(conic.m, 4);

    const equilibrated = AutoMovieGeometryMath.equilibrateQuadraticProgram(conic);
    assert.equal(equilibrated.n, conic.n);
    assert.equal(equilibrated.m, conic.m);
    assert.ok(equilibrated.d.every((v: number): boolean => v >= 1e-4 && v <= 1e4));

    const order: Int32Array = AutoMovieGeometryMath.orderQuadraticMatrix(conic);
    assert.equal(order.length, conic.n + conic.m);
    assert.equal(new Set(order).size, conic.n + conic.m);

    const memory = AutoMovieGeometryMath.createQuadraticMemory(128);
    assert.equal(memory.address, 0);
    assert.ok(memory.heap.floats.byteLength >= 128);
    assert.equal(memory.heap.floats[0], 0);
    assert.throws(() => AutoMovieGeometryMath.createQuadraticMemory(0));

    const state: IAutoMovieQuadraticState = {
      x: new Float64Array([0.5, 0.5]),
      s: new Float64Array([0, 4.5, 0.5, 3.5]),
      z: new Float64Array([0, 0, 0, 0]),
      tau: 1,
      kappa: 0,
    };
    const measured: IAutoMovieMeasureQuadraticState.IResult =
      AutoMovieGeometryMath.measureQuadraticState(conic, state);
    assert.ok(Math.abs(measured.primalResidual) <= 1e-12);
    assert.ok(Number.isFinite(measured.objective));
  });

  test("verifies QR design reduction, Jacobi SVD, basis quaternion and shortest-arc rotations", (): void => {
    // reduceQrDesign: overdetermined 3x2 least-squares system with known exact residual.
    const qr = AutoMovieGeometryMath.reduceQrDesign(
      [
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [2, 3, 5],
      { maxEntries: 64, maxWork: 256 },
    );
    assert.equal(qr.rows.length, 2);
    assert.ok(qr.orthogonalResidualNorm <= 1e-12);
    // Inconsistent system [1;1] x = [1;3] has best fit x=2 and orthogonal residual sqrt(2).
    const qrInconsistent = AutoMovieGeometryMath.reduceQrDesign(
      [[1], [1]],
      [1, 3],
      { maxEntries: 16, maxWork: 64 },
    );
    assert.ok(Math.abs(qrInconsistent.orthogonalResidualNorm - Math.SQRT2) <= 1e-12);
    assert.throws(() =>
      AutoMovieGeometryMath.reduceQrDesign([[1, 2]], [1], {
        maxEntries: 16,
        maxWork: 64,
      }),
    );

    // decomposeSingularMatrix: 3x2 matrix with known singular values 5 and 2.
    const svd = AutoMovieGeometryMath.decomposeSingularMatrix(
      [
        [3, 0],
        [4, 0],
        [0, 2],
      ],
      { maxEntries: 64, maxSweeps: 32 },
    );
    assert.equal(svd.numericalRank, 2);
    assert.ok(Math.abs(svd.singularValues[0]! - 5) <= 1e-12);
    assert.ok(Math.abs(svd.singularValues[1]! - 2) <= 1e-12);
    assert.ok(svd.relativeReconstructionResidual <= 1e-12);
    assert.throws(() =>
      AutoMovieGeometryMath.decomposeSingularMatrix([], {
        maxEntries: 16,
        maxSweeps: 16,
      }),
    );

    // quaternionFromBasis: 90-degree rotation about +Z maps X->+Y, Y->-X, Z->+Z.
    const qz = AutoMovieGeometryMath.quaternionFromBasis(
      { x: 0, y: 1, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    assert.ok(Math.abs(qz.x) <= 1e-12);
    assert.ok(Math.abs(qz.y) <= 1e-12);
    assert.ok(Math.abs(Math.abs(qz.z) - Math.SQRT1_2) <= 1e-12);
    assert.ok(Math.abs(Math.abs(qz.w) - Math.SQRT1_2) <= 1e-12);

    // rotationBetween & prepareRotationBetween across orthogonal, parallel, antiparallel and zero inputs.
    const from: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
    const to: IAutoMovieVector3 = { x: 0, y: 3, z: 0 };
    const directRot = AutoMovieGeometryMath.rotationBetween(from, to);
    const preparedRot = AutoMovieGeometryMath.prepareRotationBetween(from);
    assert.deepEqual(preparedRot(to), directRot);
    assert.ok(Math.abs(directRot.z - Math.SQRT1_2) <= 1e-12);
    assert.ok(Math.abs(directRot.w - Math.SQRT1_2) <= 1e-12);
    // Parallel -> identity; antiparallel -> 180-degree unit turn (w == 0).
    assert.deepEqual(preparedRot({ x: 5, y: 0, z: 0 }), { x: 0, y: 0, z: 0, w: 1 });
    const flip = preparedRot({ x: -1, y: 0, z: 0 });
    assert.ok(Math.abs(flip.w) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(flip.x, flip.y, flip.z) - 1) <= 1e-12);
    assert.deepEqual(
      AutoMovieGeometryMath.rotationBetween({ x: 0, y: 0, z: 0 }, to),
      { x: 0, y: 0, z: 0, w: 1 },
    );
  });

  test("verifies segment proximity, hull distance, exact 3x3 determinant, triangle interpolation, mesh partition, swing-twist, rigid velocity and compensated products", (): void => {
    // Segment proximity (7 operations) across scales and degenerate endpoints
    const segLen = AutoMovieGeometryMath.preparePointSegmentDistance(
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 0, z: 0 },
    );
    const segSq = AutoMovieGeometryMath.preparePointSegmentDistanceSquared(
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 0, z: 0 },
    );
    assert.equal(segLen({ x: 2, y: 3, z: 0 }), 3);
    assert.equal(segSq({ x: 2, y: 3, z: 0 }), 9);
    assert.equal(segLen({ x: -3, y: 4, z: 0 }), 5);

    const closest = AutoMovieGeometryMath.closestPointsBetweenSegments(
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 1, y: 3, z: -1 },
      { x: 1, y: 3, z: 1 },
    );
    assert.equal(closest.distance, 3);
    assert.deepEqual(closest.pointA, { x: 1, y: 0, z: 0 });
    assert.deepEqual(closest.pointB, { x: 1, y: 3, z: 0 });
    assert.equal(
      AutoMovieGeometryMath.segmentSegmentDistance(
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 1, y: 3, z: -1 },
        { x: 1, y: 3, z: 1 },
      ),
      3,
    );
    assert.equal(
      AutoMovieGeometryMath.segmentSegmentDistanceSquared(
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 1, y: 3, z: -1 },
        { x: 1, y: 3, z: 1 },
      ),
      9,
    );
    const below35 = AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow(3.5);
    const below25 = AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow(2.5);
    assert.equal(
      below35(
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 1, y: 3, z: -1 },
        { x: 1, y: 3, z: 1 },
      ),
      true,
    );
    assert.equal(
      below25(
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 1, y: 3, z: -1 },
        { x: 1, y: 3, z: 1 },
      ),
      false,
    );
    const xzSeg = AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ(
      { x: 0, z: 0 },
      { x: 4, z: 0 },
    );
    assert.deepEqual(xzSeg({ x: 2.5, z: 7 }), { x: 2.5, y: 0, z: 0 });
    assert.deepEqual(xzSeg({ x: 9, z: -2 }), { x: 4, y: 0, z: 0 });

    // Hull distance (2 operations)
    const sqA: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 2, y: 0, z: 2 },
      { x: 0, y: 0, z: 2 },
    ];
    const sqB: readonly IAutoMovieVector3[] = [
      { x: 5, y: 0, z: 0 },
      { x: 7, y: 0, z: 0 },
      { x: 7, y: 0, z: 2 },
      { x: 5, y: 0, z: 2 },
    ];
    const ptDist = AutoMovieGeometryMath.preparePointHullDistance(sqA);
    assert.equal(ptDist({ x: 1, y: 5, z: 1 }), 0);
    assert.equal(ptDist({ x: 5, y: 0, z: 1 }), 3);
    assert.equal(AutoMovieGeometryMath.preparePointHullDistance([])({ x: 0, y: 0, z: 0 }), Infinity);
    assert.equal(AutoMovieGeometryMath.hullDistance2D(sqA, sqB), 3);
    assert.equal(AutoMovieGeometryMath.hullDistance2D(sqA, sqA), 0);
    assert.equal(AutoMovieGeometryMath.hullDistance2D(sqA, []), Infinity);

    // Exact 3x3 determinant & Delaunay orientation
    assert.equal(
      AutoMovieGeometryMath.determinantMatrix3([1, 2, 3, 0, 4, 5, 1, 0, 6]),
      22,
    );
    assert.equal(
      AutoMovieGeometryMath.determinantMatrix3([1, 2, 3, 2, 4, 6, 3, 6, 9]),
      0,
    );
    assert.throws(() => AutoMovieGeometryMath.determinantMatrix3([1, 2, 3]));
    const tetPts: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    assert.deepEqual(
      AutoMovieGeometryMath.orientDelaunayTetrahedron(tetPts, [1, 0, 2, 3]),
      [0, 1, 2, 3],
    );

    // Triangle barycentric seating + NaN refusal
    const seated = AutoMovieGeometryMath.interpolateTrianglePoint(
      [
        { x: 0, y: 0, z: 0 },
        { x: 4, y: 0, z: 0 },
        { x: 0, y: 8, z: 0 },
      ],
      [0.25, 0.5, 0.25],
    );
    assert.deepEqual(seated, { x: 2, y: 2, z: 0 });
    assert.throws(() =>
      AutoMovieGeometryMath.interpolateTrianglePoint(
        [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
        ],
        [Number.NaN, 0.5, 0.5],
      ),
    );

    // Mesh welding, physical vertices & partition matcher
    const welded = AutoMovieGeometryMath.weldMeshVertices([
      0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0,
    ]);
    assert.deepEqual(welded.vertices, [0, 1, 2, 0]);
    assert.throws(() => AutoMovieGeometryMath.weldMeshVertices([0, 1]));

    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: [{ domain: "p", id: 1 }],
        vertices: [0, null, null],
      },
    };
    const resolved = AutoMovieGeometryMath.resolveMeshPhysicalVertices(mesh);
    assert.equal(resolved.vertices.length, 3);
    assert.throws(() =>
      AutoMovieGeometryMath.resolveMeshPhysicalVertices({
        positions: [0, 0, 0],
        physicalVertices: {
          sources: [{ domain: "p", id: 0.5 }],
          vertices: [0],
        },
      }),
    );
    const matcher = AutoMovieGeometryMath.createMeshPhysicalPartitionMatcher(mesh);
    assert.equal(matcher(mesh), true);
    assert.equal(matcher({ ...mesh, indices: [0, 2, 1] }), false);

    // Swing-twist decomposition & projection
    const twistAxis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const splitST = AutoMovieGeometryMath.prepareDecomposeSwingTwist(twistAxis);
    const projST = AutoMovieGeometryMath.prepareSwingTwistComponent(twistAxis);
    const pureTwist = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const st = splitST(pureTwist);
    assert.ok(Math.abs(st.swing.w - 1) <= 1e-12);
    assert.ok(Math.abs(st.twist.y - Math.SQRT1_2) <= 1e-12);
    assert.equal(projST({ x: 1, y: 0, z: 0, w: 0 }), null);

    // Rigid transform velocity + NaN / half-turn refusals
    const vel = AutoMovieGeometryMath.rigidTransformVelocity(
      { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      {
        translation: { x: 5, y: 2, z: -1 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
      2,
    );
    assert.deepEqual(vel.linear, { x: 2, y: 0, z: -2 });
    assert.ok(Math.abs(vel.angular.z - Math.PI / 4) <= 1e-12);
    assert.throws(() =>
      AutoMovieGeometryMath.rigidTransformVelocity(
        { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        Number.NaN,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryMath.rigidTransformVelocity(
        { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
        1,
      ),
    );

    // Compensated TwoProduct/TwoSum accumulator (Ogita-Rump-Oishi 2005)
    const acc: Float64Array = new Float64Array(2);
    AutoMovieGeometryMath.addQuadraticProduct(acc, 0, 1e16, 1);
    AutoMovieGeometryMath.addQuadraticProduct(acc, 0, 1, 1);
    AutoMovieGeometryMath.addQuadraticProduct(acc, 0, -1e16, 1);
    assert.equal(acc[0]! + acc[1]!, 1);
  });

  test("verifies pinned elastica, polynomial unit roots, quaternion critical ratios, rigid mesh fit and Delaunay tetrahedralization", (): void => {
    // Pinned elastica: chord, parameter inversion, slope antisymmetry, curvature scaling & refusals
    assert.equal(AutoMovieGeometryMath.pinnedElasticaChord(0), 1);
    const readParam = AutoMovieGeometryMath.preparePinnedElasticaParameter();
    assert.equal(readParam(1), 0);
    assert.equal(readParam(1.25), 0);
    for (const ratio of [0.25, 0.6, 0.92]) {
      const m: number = readParam(ratio);
      assert.ok(m > 0 && m < AutoMovieGeometryMath.PINNED_ELASTICA_HIGHEST);
      assert.ok(Math.abs(AutoMovieGeometryMath.pinnedElasticaChord(m) - ratio) <= 1e-10);
      const slope = AutoMovieGeometryMath.preparePinnedElasticaSlope(m);
      assert.ok(Math.abs(slope(0.5)) <= 1e-12);
      assert.ok(Math.abs(slope(0.2) + slope(0.8)) <= 1e-12);
      const k1: number = AutoMovieGeometryMath.pinnedElasticaCurvature(m, 1);
      const k4: number = AutoMovieGeometryMath.pinnedElasticaCurvature(m, 4);
      assert.ok(k1 > 0 && Math.abs(k1 - 4 * k4) <= 1e-12);
    }
    const straightSlope = AutoMovieGeometryMath.preparePinnedElasticaSlope(0);
    assert.equal(straightSlope(0.3), 0);
    assert.equal(AutoMovieGeometryMath.pinnedElasticaCurvature(0, 2), 0);
    assert.throws(() => readParam(-1));
    assert.throws(() => readParam(Number.NaN));

    // Exact polynomial roots on [0, 1]: linear, quadratic, cubic, tangency & constant
    const rLinear: number[] = AutoMovieGeometryMath.polynomialUnitRoots([-0.25, 1]);
    assert.equal(rLinear.length, 1);
    assert.ok(Math.abs(rLinear[0]! - 0.25) <= 1e-14);
    const rQuad: number[] = AutoMovieGeometryMath.polynomialUnitRoots([0.12, -0.7, 1]);
    assert.equal(rQuad.length, 2);
    assert.ok(Math.abs(rQuad[0]! - 0.3) <= 1e-12 && Math.abs(rQuad[1]! - 0.4) <= 1e-12);
    const rTangent: number[] = AutoMovieGeometryMath.polynomialUnitRoots([0.25, -1, 1]);
    assert.equal(rTangent.length, 1);
    assert.ok(Math.abs(rTangent[0]! - 0.5) <= 1e-7);
    assert.deepEqual(AutoMovieGeometryMath.polynomialUnitRoots([5]), []);
    assert.deepEqual(AutoMovieGeometryMath.polynomialUnitRoots([1, 0, 1]), []);

    // Quaternion slerp critical ratios: regular arc, negative-dot flip and near-parallel nlerp
    const qA = { x: 0, y: 0, z: 0, w: 1 };
    const qB = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    const critPos: number[] = AutoMovieGeometryMath.quaternionInterpolationCriticalRatios(qA, qB);
    const critNeg: number[] = AutoMovieGeometryMath.quaternionInterpolationCriticalRatios(qA, {
      x: -qB.x,
      y: -qB.y,
      z: -qB.z,
      w: -qB.w,
    });
    assert.deepEqual(critPos, critNeg);
    assert.ok(critPos.every((u: number): boolean => u > 0 && u < 1));
    assert.deepEqual(
      AutoMovieGeometryMath.quaternionInterpolationCriticalRatios(qA, {
        x: 0.001,
        y: 0,
        z: 0,
        w: Math.sqrt(1 - 1e-6),
      }),
      [],
    );

    // Rigid mesh transform fit across scales (1e-2 to 1e2), collapsed covariance & bad selection refusal
    for (const scale of [1e-2, 1, 1e2]) {
      const ref: number[] = [
        0, 0, 0,
        scale, 0, 0,
        0, 2 * scale, 0,
        0, 0, 3 * scale,
      ];
      // 90-degree rotation about +Z: (x, y, z) -> (-y, x, z), plus translation (5, -2, 7)*scale
      const tx: number = 5 * scale;
      const ty: number = -2 * scale;
      const tz: number = 7 * scale;
      const target: number[] = [];
      for (let i: number = 0; i < ref.length; i += 3) {
        target.push(-ref[i + 1]! + tx, ref[i]! + ty, ref[i + 2]! + tz);
      }
      const fit = AutoMovieGeometryMath.prepareFitRigidMeshTransform(ref, [0, 1, 2, 3])(target);
      assert.ok(Math.abs(Math.abs(fit.rotation.w) - Math.SQRT1_2) <= 1e-11);
      assert.ok(Math.abs(Math.abs(fit.rotation.z) - Math.SQRT1_2) <= 1e-11);
      assert.ok(Math.abs(fit.rotation.x) <= 1e-11 && Math.abs(fit.rotation.y) <= 1e-11);
    }
    const collapsed = AutoMovieGeometryMath.prepareFitRigidMeshTransform(
      [1, 2, 3],
      [0],
    )([4, 6, 8]);
    assert.deepEqual(collapsed.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(collapsed.referenceCenter, { x: 1, y: 2, z: 3 });
    assert.deepEqual(collapsed.targetCenter, { x: 4, y: 6, z: 8 });
    assert.throws(() => AutoMovieGeometryMath.prepareFitRigidMeshTransform([0, 0, 0], []));
    assert.throws(() => AutoMovieGeometryMath.prepareFitRigidMeshTransform([0, 0, 0], [0, 0]));

    // Delaunay circumsphere predicate & tetrahedralization (cube, flat/coplanar & <4 points)
    const tetPts: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 },
      { x: 0, y: 0, z: 2 },
    ];
    const inSphere = AutoMovieGeometryMath.prepareDelaunayCircumscribes(tetPts, [0, 1, 2, 3]);
    assert.equal(inSphere({ x: 0.5, y: 0.5, z: 0.5 }), true);
    assert.equal(inSphere({ x: 2, y: 2, z: 2 }), false); // cospherical on circumsphere
    assert.equal(inSphere({ x: 5, y: 5, z: 5 }), false);
    const flatInSphere = AutoMovieGeometryMath.prepareDelaunayCircumscribes(
      [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 1, y: 1, z: 0 },
      ],
      [0, 1, 2, 3],
    );
    assert.equal(flatInSphere({ x: 0.5, y: 0.5, z: 0.5 }), false);

    const cube: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 1 },
      { x: 0, y: 1, z: 1 },
      { x: 1, y: 1, z: 1 },
    ];
    const mesh: IAutoMovieTetrahedralizedMesh = AutoMovieGeometryMath.tetrahedralizeDelaunay(cube);
    assert.ok(mesh.tetrahedra.length >= 5);
    let totalVol6: number = 0;
    for (const tet of mesh.tetrahedra) {
      const vol6: number = AutoMovieGeometryMath.delaunayVolume(cube, tet);
      assert.ok(vol6 > 0);
      totalVol6 += vol6;
      const check = AutoMovieGeometryMath.prepareDelaunayCircumscribes(cube, tet);
      for (let i: number = 0; i < cube.length; i++) {
        if (!tet.includes(i)) assert.equal(check(cube[i]!), false);
      }
    }
    assert.ok(Math.abs(totalVol6 - 6) <= 1e-12);
    assert.deepEqual(AutoMovieGeometryMath.tetrahedralizeDelaunay(cube.slice(0, 3)).tetrahedra, []);
    assert.deepEqual(AutoMovieGeometryMath.tetrahedralizeDelaunay(cube.slice(0, 4)).tetrahedra, []);
  });

  test("verifies simplex quadratic, bounded displacement and the full quadratic program solver suite", (): void => {
    // minimizeSimplexQuadratic across scales, declined charge and NaN refusal
    for (const scale of [0.1, 1, 10]) {
      const res = AutoMovieGeometryMath.minimizeSimplexQuadratic(
        2,
        [
          { indices: [0], values: [scale], offset: 0 },
          { indices: [1], values: [scale], offset: 0 },
        ],
        1e-9,
        { maxIterations: 200, maxEntries: 1000, maxWork: 100000 },
      );
      assert.equal(res.success, true);
      if (res.success) {
        assert.ok(Math.abs(res.value.weights[0]! - 0.5) <= 1e-5);
        assert.ok(Math.abs(res.value.weights[1]! - 0.5) <= 1e-5);
      }
    }
    const declinedError: IAutoMovieConstraintError = {
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      path: "$input.budget",
      value: 0,
      expected: "Work available for the next solver operation",
      reason: "Stopped by caller budget",
      fix: "Allocate more work",
    };
    const declined = AutoMovieGeometryMath.minimizeSimplexQuadratic<IAutoMovieConstraintError>(
      1,
      [{ indices: [0], values: [1], offset: 0 }],
      1e-6,
      { maxIterations: 10, maxEntries: 100, maxWork: 100 },
      {
        charge: (): IAutoMovieResult<null, IAutoMovieConstraintError> => ({
          success: false,
          value: null,
          errors: [declinedError],
        }),
      },
    );
    assert.equal(declined.success, false);
    assert.throws(() =>
      AutoMovieGeometryMath.minimizeSimplexQuadratic(
        Number.NaN,
        [{ indices: [0], values: [1], offset: 0 }],
        1e-6,
        { maxIterations: 10, maxEntries: 100, maxWork: 100 },
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryMath.minimizeSimplexQuadratic(
        1,
        [{ indices: [0], values: [1], offset: 0 }],
        Number.NaN,
        { maxIterations: 10, maxEntries: 100, maxWork: 100 },
      ),
    );

    // solveBoundedDisplacement: already-clear, feasible, conflicting caps & NaN refusal
    const clearDisp = AutoMovieGeometryMath.solveBoundedDisplacement({
      mass: [1, 1],
      upper: [2, 2],
      constraints: [
        { group: 0, row: { indices: [0], weights: [1], lower: null, upper: 1 } },
      ],
      tolerance: 1e-6,
      maximumRounds: 4,
    });
    assert.equal(clearDisp.success, true);
    if (clearDisp.success) {
      assert.equal(clearDisp.value.rounds, 0);
      assert.deepEqual(clearDisp.value.travel, [0, 0]);
    }
    const activeDisp = AutoMovieGeometryMath.solveBoundedDisplacement({
      mass: [1, 1],
      upper: [3, 3],
      constraints: [
        { group: 0, row: { indices: [0, 1], weights: [1, 1], lower: 2, upper: null } },
      ],
      tolerance: 1e-6,
      maximumRounds: 4,
    });
    assert.equal(activeDisp.success, true);
    if (activeDisp.success) {
      assert.ok(Math.abs(activeDisp.value.travel[0]! - 1) <= 1e-5);
      assert.ok(Math.abs(activeDisp.value.travel[1]! - 1) <= 1e-5);
    }
    const impossibleDisp = AutoMovieGeometryMath.solveBoundedDisplacement({
      mass: [1],
      upper: [1],
      constraints: [
        { group: 0, row: { indices: [0], weights: [1], lower: 3, upper: null } },
      ],
      tolerance: 1e-6,
      maximumRounds: 4,
    });
    assert.equal(impossibleDisp.success, false);
    assert.ok(impossibleDisp.value !== null && Math.abs(impossibleDisp.value.travel[0]! - 1) <= 1e-5);
    const badDisp = AutoMovieGeometryMath.solveBoundedDisplacement({
      mass: [Number.NaN],
      upper: [1],
      constraints: [],
      tolerance: 1e-6,
      maximumRounds: 4,
    });
    assert.equal(badDisp.success, false);
    assert.equal(badDisp.value, null);

    // Full QP solver suite across scales: solveQuadraticProgram, solveQuadraticKernel,
    // prepareEqualityQuadraticProgram, createQuadraticFactor, prepareQuadraticFactor,
    // solveQuadraticInterior, solveQuadraticStep, createQuadraticConstraintBasis,
    // solveQuadraticWorkingSetStep, polishQuadraticProgram, refineQuadraticProgram
    for (const scale of [0.25, 1, 8]) {
      // min 0.5*(2*x0^2 + 2*x1^2) - 4*s*x0 - 2*s*x1 s.t. x0 + x1 <= 2*s -> x0 = 1.5*s, x1 = 0.5*s
      const qpInput: IAutoMovieSolveQuadraticProgram.IInput = {
        diagonal: [2, 2],
        linear: [-4 * scale, -2 * scale],
        rows: [{ indices: [0, 1], weights: [1, 1], lower: null, upper: 2 * scale }],
      };
      const solved = AutoMovieGeometryMath.solveQuadraticProgram(qpInput);
      assert.equal(solved.status, 1);
      assert.ok(Math.abs(solved.primal[0]! - 1.5 * scale) <= 1e-6 * scale);
      assert.ok(Math.abs(solved.primal[1]! - 0.5 * scale) <= 1e-6 * scale);

      // solveQuadraticKernel + zero-variable negative status
      const assembled = AutoMovieGeometryMath.assembleQuadraticProgram(qpInput);
      const kernel = AutoMovieGeometryMath.solveQuadraticKernel(assembled);
      assert.equal(kernel.status, 1);
      assert.ok(Math.abs(kernel.primal[0]! - 1.5 * scale) <= 1e-6 * scale);
    }
    const zeroKernel = AutoMovieGeometryMath.solveQuadraticKernel({
      diagonal: [],
      linear: [],
      columns: [0],
      rowIndices: [],
      values: [],
      lower: [0],
      upper: [1],
    });
    assert.ok(zeroKernel.status < 0 && Number.isNaN(zeroKernel.objective));
    const infeasibleQp = AutoMovieGeometryMath.solveQuadraticProgram({
      diagonal: [1],
      linear: [0],
      rows: [
        { indices: [0], weights: [1], lower: 2, upper: null },
        { indices: [0], weights: [1], lower: null, upper: 1 },
      ],
    });
    assert.notEqual(infeasibleQp.status, 1);

    // prepareEqualityQuadraticProgram: repeated RHS solves & interval refusal
    const eqInput: IAutoMovieSolveQuadraticProgram.IInput = {
      diagonal: [2, 2],
      linear: [0, 0],
      rows: [{ indices: [0, 1], weights: [1, 1], lower: 2, upper: 2 }],
    };
    const solveEq = AutoMovieGeometryMath.prepareEqualityQuadraticProgram(eqInput);
    const eq1 = solveEq([4]);
    const eq2 = solveEq([10]);
    assert.equal(eq1.status, 1);
    assert.equal(eq2.status, 1);
    assert.ok(Math.abs(eq1.primal[0]! - 2) <= 1e-7 && Math.abs(eq2.primal[0]! - 5) <= 1e-7);
    assert.throws(() => solveEq([1, 2]));
    assert.throws(() =>
      AutoMovieGeometryMath.prepareEqualityQuadraticProgram({
        diagonal: [2],
        linear: [0],
        rows: [{ indices: [0], weights: [1], lower: 0, upper: 2 }],
      }),
    );

    // createQuadraticFactor, prepareQuadraticFactor, solveQuadraticInterior, solveQuadraticStep
    const conicBase: IAutoMovieQuadraticConicProgram =
      AutoMovieGeometryMath.equilibrateQuadraticProgram(
        AutoMovieGeometryMath.createQuadraticConicProgram(
          AutoMovieGeometryMath.assembleQuadraticProgram({
            diagonal: [2],
            linear: [-4],
            rows: [{ indices: [0], weights: [1], lower: null, upper: 1 }],
          }),
        ),
      );
    const factor = AutoMovieGeometryMath.createQuadraticFactor(conicBase);
    const bindFactor = AutoMovieGeometryMath.prepareQuadraticFactor(conicBase);
    const boundFactor = bindFactor(conicBase);
    const solveKkt = boundFactor.update(Float64Array.of(1));
    assert.ok(solveKkt !== undefined);
    const kktRhs: Float64Array = Float64Array.of(-conicBase.q[0]!, conicBase.b[0]!);
    const constSol = solveKkt!(kktRhs);
    assert.ok(constSol !== undefined);
    assert.equal(solveKkt!(new Float64Array(0)), undefined);
    assert.throws(() => bindFactor({ ...conicBase, n: 2 }), RangeError);

    const stepState: IAutoMovieQuadraticState = {
      x: Float64Array.of(0.5),
      s: Float64Array.of(0.5),
      z: Float64Array.of(1),
      tau: 1,
      kappa: 1,
    };
    const reading: IAutoMovieMeasureQuadraticState.IResult =
      AutoMovieGeometryMath.measureQuadraticState(conicBase, stepState);
    const stepDir = AutoMovieGeometryMath.solveQuadraticStep(
      conicBase,
      stepState,
      reading,
      solveKkt!,
      constSol!,
      0,
      0.5,
      1,
    );
    assert.ok(stepDir !== undefined && Number.isFinite(stepDir.x[0]!));
    assert.equal(
      AutoMovieGeometryMath.solveQuadraticStep(
        conicBase,
        stepState,
        reading,
        (): undefined => undefined,
        constSol!,
        0,
        0.5,
        1,
      ),
      undefined,
    );

    const ws: Float64Array = AutoMovieGeometryMath.createQuadraticMemory(
      8 * (conicBase.n + 2 * conicBase.m),
    ).heap.floats;
    const interior = AutoMovieGeometryMath.solveQuadraticInterior(
      conicBase,
      ws,
      1,
      factor,
    );
    assert.equal(interior.status, 1);
    assert.ok(Math.abs(interior.primal[0]! - 1) <= 1e-7);

    // createQuadraticConstraintBasis & solveQuadraticWorkingSetStep
    const basis = AutoMovieGeometryMath.createQuadraticConstraintBasis(
      [{ indices: [0, 1], weights: [1, 1], lower: 2, upper: 2 }],
      [2],
      [true],
      2,
    );
    assert.equal(basis.refusal, null);
    assert.equal(basis.rank, 1);
    const badBasis = AutoMovieGeometryMath.createQuadraticConstraintBasis(
      [{ indices: [0], weights: [0], lower: 1, upper: 1 }],
      [1],
      [true],
      1,
    );
    assert.notEqual(badBasis.refusal, null);
    const nanBasis = AutoMovieGeometryMath.createQuadraticConstraintBasis([], [], [], Number.NaN);
    assert.equal(nanBasis.refusal, "working-basis-dimension-not-representable");

    const wsStep = AutoMovieGeometryMath.solveQuadraticWorkingSetStep(
      [2, 2],
      [-2, -6],
      [{ indices: [0, 1], weights: [1, 1], lower: 2, upper: 2 }],
      [2],
      [true],
      [1, 1],
    );
    assert.equal(wsStep.refusal, null);
    assert.ok(wsStep.primal !== null);
    assert.ok(Math.abs(wsStep.primal![0]! - 0) <= 1e-12 && Math.abs(wsStep.primal![1]! - 2) <= 1e-12);
    const badWsStep = AutoMovieGeometryMath.solveQuadraticWorkingSetStep(
      [2],
      [0],
      [{ indices: [0], weights: [0], lower: 1, upper: 1 }],
      [1],
      [true],
      [0],
    );
    assert.notEqual(badWsStep.refusal, null);

    // polishQuadraticProgram & refineQuadraticProgram
    const polishInput: IAutoMovieSolveQuadraticProgram.IInput = {
      diagonal: [2],
      linear: [-4],
      rows: [{ indices: [0], weights: [1], lower: null, upper: 1 }],
    };
    const nativePerturbed: IAutoMovieSolveQuadraticProgram.IResult = {
      status: 1,
      iterations: 5,
      primalResidual: 0,
      dualResidual: 0.5,
      objective: -3,
      dualObjective: -3,
      primal: [1],
      dual: [1.5],
      maximumViolation: 0,
      stationarityResidual: 0.5,
    };
    const polished = AutoMovieGeometryMath.polishQuadraticProgram(
      polishInput,
      nativePerturbed,
      { tolerance: 1e-9, maximumRefinements: 8 },
      [
        {
          indices: [0],
          weights: [1],
          lower: null,
          upper: 1,
          lowerOwner: -1,
          upperOwner: 0,
          originals: [0],
        },
      ],
      (p: readonly number[], d: readonly number[]): number =>
        Math.max(Math.max(0, p[0]! - 1), Math.abs(2 * p[0]! - 4 + d[0]!), Math.abs((p[0]! - 1) * d[0]!)),
      (p: readonly number[], d: readonly number[]): number[] => [2 * p[0]! - 4 + d[0]!],
      (_row: number, val: number, mult: number): number => Math.abs((val - 1) * mult),
      true,
    );
    assert.ok(Math.abs(polished.dual[0]! - 2) <= 1e-12);
    assert.throws(() =>
      AutoMovieGeometryMath.polishQuadraticProgram(
        polishInput,
        nativePerturbed,
        { tolerance: 1e-9, maximumRefinements: Number.NaN },
        [],
        (): number => 0,
        (): number[] => [0],
        (): number => 0,
        true,
      ),
    );

    const refined = AutoMovieGeometryMath.refineQuadraticProgram(
      polishInput,
      nativePerturbed,
      { tolerance: 1e-9, maximumRefinements: 8 },
    );
    assert.equal(refined.polishing?.accepted, true);
    assert.ok(Math.abs(refined.dual[0]! - 2) <= 1e-12);
    const unrefined = AutoMovieGeometryMath.refineQuadraticProgram(
      polishInput,
      { ...nativePerturbed, status: 4 },
      { tolerance: 1e-9, maximumRefinements: 8 },
    );
    assert.equal(unrefined.status, 4);
    assert.equal(unrefined.polishing, undefined);
    assert.throws(() =>
      AutoMovieGeometryMath.refineQuadraticProgram(
        polishInput,
        nativePerturbed,
        { tolerance: Number.NaN, maximumRefinements: 8 },
      ),
    );
  });

  test("verifies extreme-scale bounds, work counts, prepared reuse, and edit-undo parity across math operations", (): void => {
    // 1. Scalar arithmetic, binary64, Bessel I0, and compensated products at boundary/extreme scales.
    assert.ok(Math.abs(AutoMovieGeometryMath.kaiserBesselI0(10) - 2815.7166284662544) <= 1e-11);
    assert.ok(Math.abs(AutoMovieGeometryMath.kaiserBesselI0(20) - 43558282.55955353) <= 1e-5);
    assert.ok(Number.isFinite(AutoMovieGeometryMath.kaiserBesselI0(700)));
    assert.equal(AutoMovieGeometryMath.kaiserBesselI0(800), Infinity);

    const accBig = new Float64Array(2);
    AutoMovieGeometryMath.addQuadraticProduct(accBig, 0, 1e180, 1e100);
    AutoMovieGeometryMath.addQuadraticProduct(accBig, 0, -1e180, 1e100);
    assert.equal(accBig[0]! + accBig[1]!, 0);
    const accExact = new Float64Array(2);
    const aOdd = 1 + 2 ** -26;
    const bOdd = 1 + 2 ** -27;
    AutoMovieGeometryMath.addQuadraticProduct(accExact, 0, aOdd, bOdd);
    assert.equal(accExact[1]!, 2 ** -53);

    const hugePeriod = 1.5e308;
    const hugeWrapped = AutoMovieGeometryMath.addPositiveModulo(1e308, 1e308, hugePeriod);
    assert.ok(Math.abs(hugeWrapped - 0.5e308) <= 1e294);
    assert.equal(AutoMovieGeometryMath.positiveModulo(-Number.MIN_VALUE, 1), 0);
    assert.equal(AutoMovieGeometryMath.midpoint(Number.MIN_VALUE, Number.MIN_VALUE), Number.MIN_VALUE);
    assert.equal(AutoMovieGeometryMath.midpoint(-Number.MAX_VALUE, Number.MAX_VALUE), 0);
    assert.equal(AutoMovieGeometryMath.roundToThousandths(-1.2346), -1.235);
    assert.equal(AutoMovieGeometryMath.pow(2, -1074), Number.MIN_VALUE);
    assert.equal(AutoMovieGeometryMath.exp(-1000), 0);
    assert.equal(AutoMovieGeometryMath.exp(1000), Infinity);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(2 ** -500, 2 ** -500) / 2 ** -500 - Math.SQRT2) <= 1e-14);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(2 ** 500, 2 ** 500) / 2 ** 500 - Math.SQRT2) <= 1e-14);

    // 2. Bracketed search work-count controls vs pure bisection/golden section and known endpoint reuse.
    const smoothTarget = 0.37123456;
    const tol = 1e-11;
    let bisectionCalls = 0;
    AutoMovieGeometryMath.bracketedBisection(
      (x: number): boolean => { ++bisectionCalls; return x < smoothTarget; },
      0,
      1,
      tol,
    );
    const expectedBisections = Math.ceil(Math.log2(1 / tol));
    assert.ok(bisectionCalls <= expectedBisections + 2, `bisection calls=${bisectionCalls}`);

    let illinoisRootCalls = 0;
    const rootSol = AutoMovieGeometryMath.bracketedRoot(
      (x: number): number => { ++illinoisRootCalls; return x * x * x - smoothTarget ** 3; },
      0,
      1,
      tol,
    );
    assert.ok(Math.abs(rootSol - smoothTarget) <= tol * 2);
    assert.ok(illinoisRootCalls < bisectionCalls, `Illinois ${illinoisRootCalls} should beat bisection ${bisectionCalls}`);

    let searchCalls = 0;
    const searchRes = AutoMovieGeometryMath.bracketedRootSearch(
      (x: number): number | null => { ++searchCalls; return x * x * x - smoothTarget ** 3; },
      0,
      1,
      tol,
    );
    assert.equal(searchRes.success, true);
    assert.ok(searchCalls < bisectionCalls);

    let crossCalls = 0;
    let pastCalls = 0;
    const crossNoKnown = AutoMovieGeometryMath.bracketedCrossing({
      f: (x: number): number => { ++crossCalls; return x * x * x - smoothTarget ** 3; },
      past: (v: number): boolean => { ++pastCalls; return v > 0; },
      low: 0,
      high: 1,
      tolerance: tol,
    });
    assert.ok(crossNoKnown.high - crossNoKnown.low <= tol);
    assert.ok(crossCalls < bisectionCalls);
    assert.equal(pastCalls, crossCalls - 2);
    const noKnownCount = crossCalls;
    crossCalls = 0;
    AutoMovieGeometryMath.bracketedCrossing({
      f: (x: number): number => { ++crossCalls; return x * x * x - smoothTarget ** 3; },
      past: (v: number): boolean => v > 0,
      low: 0,
      high: 1,
      tolerance: tol,
      known: { low: -(smoothTarget ** 3), high: 1 - smoothTarget ** 3 },
    });
    assert.equal(crossCalls, noKnownCount - 2);

    let checkedCalls = 0;
    const checkedRes = AutoMovieGeometryMath.checkedCrossing<IAutoMovieError>({
      f: (x: number): IAutoMovieResult<number, IAutoMovieError, null> => {
        ++checkedCalls;
        return { success: true, value: x * x * x - smoothTarget ** 3 };
      },
      past: (v: number): boolean => v > 0,
      low: 0,
      high: 1,
      tolerance: tol,
      known: { low: -(smoothTarget ** 3), high: 1 - smoothTarget ** 3 },
    });
    assert.equal(checkedRes.success, true);
    assert.equal(checkedCalls, crossCalls);

    let brentCalls = 0;
    const minSmooth = AutoMovieGeometryMath.bracketedMinimum(
      (x: number): number => { ++brentCalls; return (x - smoothTarget) ** 2 + 1; },
      0,
      1,
      1e-9,
    );
    assert.ok(Math.abs(minSmooth.at - smoothTarget) <= 1e-6);
    const goldenBound = Math.ceil(Math.log(1e-9) / Math.log(0.6180339887498949));
    assert.ok(brentCalls < goldenBound, `Brent ${brentCalls} should beat golden ${goldenBound}`);
    const minKink = AutoMovieGeometryMath.bracketedMinimum(
      (x: number): number => Math.abs(x - 0.63),
      0,
      1,
      1e-7,
    );
    assert.ok(Math.abs(minKink.at - 0.63) <= 1e-5);

    // 3. Segment proximity extreme scales, parallel tie-breaking, and prepared single-read reuse.
    const parallel = AutoMovieGeometryMath.closestPointsBetweenSegments(
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 0, z: 0 },
      { x: 1, y: 2, z: 0 },
      { x: 5, y: 2, z: 0 },
    );
    assert.equal(parallel.distance, 2);
    assert.deepEqual(parallel.pointA, { x: 1, y: 0, z: 0 });
    assert.deepEqual(parallel.pointB, { x: 1, y: 2, z: 0 });
    for (const s of [2 ** -300, 2 ** 300]) {
      assert.ok(
        Math.abs(
          AutoMovieGeometryMath.segmentSegmentDistance(
            { x: 0, y: 0, z: 0 },
            { x: 2 * s, y: 0, z: 0 },
            { x: s, y: 3 * s, z: -s },
            { x: s, y: 3 * s, z: s },
          ) / s - 3,
        ) <= 1e-12,
      );
      const xz = AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ(
        { x: 0, z: 0 },
        { x: 4 * s, z: 0 },
      );
      assert.ok(Math.abs(xz({ x: 2 * s, z: 5 * s }).x / s - 2) <= 1e-12);
    }
    let segReads = 0;
    const watchedA = {
      get x(): number { ++segReads; return 0; },
      get y(): number { ++segReads; return 0; },
      get z(): number { ++segReads; return 0; },
    };
    const segDist = AutoMovieGeometryMath.preparePointSegmentDistance(watchedA, { x: 4, y: 0, z: 0 });
    const segDistReads = segReads;
    for (let i = 0; i < 16; ++i) segDist({ x: i * 0.25, y: 1, z: 0 });
    assert.equal(segReads, segDistReads);

    segReads = 0;
    const segSqDist = AutoMovieGeometryMath.preparePointSegmentDistanceSquared(watchedA, { x: 4, y: 0, z: 0 });
    const segSqReads = segReads;
    for (let i = 0; i < 16; ++i) segSqDist({ x: i * 0.25, y: 1, z: 0 });
    assert.equal(segReads, segSqReads);

    segReads = 0;
    const xzWatched = AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ(watchedA, { x: 4, z: 0 });
    const xzReads = segReads;
    for (let i = 0; i < 16; ++i) xzWatched({ x: i * 0.25, z: 2 });
    assert.equal(segReads, xzReads);

    const below = AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow(2.5);
    assert.equal(below({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 2, z: 0 }, { x: 1, y: 3, z: 0 }), true);
    assert.equal(below({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 3, z: 0 }, { x: 1, y: 4, z: 0 }), false);

    // 4. Exact signs (orient2d, determinantMatrix3, cofactorJacobian) and exact-Sturm polynomialUnitRoots.
    const big = 2 ** 50;
    assert.ok(AutoMovieGeometryMath.orient2d([0, 0], [big, big], [big + 1, big + 2]) > 0);
    assert.equal(AutoMovieGeometryMath.orient2d([0, 0], [big, big], [2 * big, 2 * big]), 0);
    // Nearly singular 3x3 determinant whose binary64 expansion cancels: exact sign is +1.
    const nearDet = AutoMovieGeometryMath.determinantMatrix3([
      1, 2 ** 26, 0,
      2 ** -26, 1 + 2 ** -52, 0,
      0, 0, 1,
    ]);
    assert.ok(nearDet > 0);
    const cofPos = AutoMovieGeometryMath.cofactorJacobian([
      1, 2 ** 26, 0,
      2 ** -26, 1 + 2 ** -52, 0,
      0, 0, 1,
    ]);
    assert.ok(cofPos.determinant > 0);
    // Exact double root at 0.5 with shifted constant triggering Sturm isolation + edit/undo parity.
    const doublePoly = [0.25, -1, 1];
    const rDouble = AutoMovieGeometryMath.polynomialUnitRoots(doublePoly);
    assert.equal(rDouble.length, 1);
    assert.ok(Math.abs(rDouble[0]! - 0.5) <= 1e-7);
    assert.deepEqual(AutoMovieGeometryMath.polynomialUnitRoots([0.25 + 1e-12, -1, 1]), []);
    assert.deepEqual(AutoMovieGeometryMath.polynomialUnitRoots(doublePoly), rDouble);

    // 5. Dense linear algebra: reduceQrDesigns batched vs repeated, prepareLinearSystem(Pair) reuse & isolation.
    const designRows = [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, -1],
    ];
    const rights = [
      [1, 2, 3, 0],
      [4, 1, 5, 7],
      [0, 3, 3, -3],
    ];
    const batchQr = AutoMovieGeometryMath.reduceQrDesigns(designRows, rights, {
      maxEntries: 64,
      maxWork: 256,
    });
    assert.equal(batchQr.rights.length, 3);
    for (let k = 0; k < 3; ++k) {
      const single = AutoMovieGeometryMath.reduceQrDesign(designRows, rights[k]!, {
        maxEntries: 64,
        maxWork: 256,
      });
      assert.deepEqual(batchQr.rows, single.rows);
      assert.deepEqual(batchQr.rights[k], single.right);
      assert.ok(Math.abs(batchQr.orthogonalResidualNorms[k]! - single.orthogonalResidualNorm) <= 1e-12);
    }

    const mutableMat = [
      [4, 1, 0],
      [1, 3, 1],
      [0, 1, 2],
    ];
    const lu = AutoMovieGeometryMath.prepareLinearSystem(mutableMat)!;
    const luPair = AutoMovieGeometryMath.prepareLinearSystemPair(mutableMat)!;
    const expectedLu = AutoMovieGeometryMath.solveLinearSystem(mutableMat, [5, 5, 3])!;
    mutableMat[0]![0] = 999;
    assert.deepEqual(lu([5, 5, 3]), expectedLu);
    assert.deepEqual(luPair.solve([5, 5, 3]), expectedLu);
    const transLu = luPair.solveTransposed([5, 5, 3]);
    assert.ok(transLu.every((v: number, i: number): boolean => Math.abs(v - expectedLu[i]!) <= 1e-14));

    // 6. Prepared readers reuse (Hermite, RigidMeshFit, TransformedBoxBounds, RotationBetween, SwingTwist, Elastica, Delaunay, Hull).
    const hermite = AutoMovieGeometryMath.prepareCubicHermiteValue(1, 2, 5, -1, 2);
    const h05 = hermite(0.5);
    assert.equal(hermite(0.5), h05);

    const refCoords = [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3];
    const fitReader = AutoMovieGeometryMath.prepareFitRigidMeshTransform(refCoords, [0, 1, 2, 3]);
    refCoords[3] = 999;
    const fitIdentity = fitReader([0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3]);
    assert.ok(Math.abs(Math.abs(fitIdentity.rotation.w) - 1) <= 1e-12);

    const boxInput = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 2, z: 3 } };
    const boxFn = AutoMovieGeometryMath.prepareTransformedBoxBounds(boxInput);
    boxInput.max.x = 999;
    const idMat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    assert.deepEqual(boxFn(idMat).max, { x: 1, y: 2, z: 3 });

    let axisReads = 0;
    const watchedAxis = {
      get x(): number { ++axisReads; return 0; },
      get y(): number { ++axisReads; return 1; },
      get z(): number { ++axisReads; return 0; },
    };
    const rotFrom = AutoMovieGeometryMath.prepareRotationBetween(watchedAxis);
    const rotReads = axisReads;
    for (let i = 0; i < 16; ++i) rotFrom({ x: 1, y: i * 0.1, z: 0 });
    assert.equal(axisReads, rotReads);

    axisReads = 0;
    const splitST = AutoMovieGeometryMath.prepareDecomposeSwingTwist(watchedAxis);
    const splitReads = axisReads;
    for (let i = 0; i < 16; ++i) splitST({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
    assert.equal(axisReads, splitReads);

    axisReads = 0;
    const projST = AutoMovieGeometryMath.prepareSwingTwistComponent(watchedAxis);
    const projReads = axisReads;
    for (let i = 0; i < 16; ++i) projST({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
    assert.equal(axisReads, projReads);

    const elasticaParam = AutoMovieGeometryMath.preparePinnedElasticaParameter();
    const m06 = elasticaParam(0.6);
    assert.equal(elasticaParam(0.6), m06);
    const elasticaSlope = AutoMovieGeometryMath.preparePinnedElasticaSlope(m06);
    assert.equal(elasticaSlope(0.25), -elasticaSlope(0.75));

    // Delaunay circumsphere snapshot reuse across 16 probes.
    const tet = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 },
      { x: 0, y: 0, z: 2 },
    ];
    const inSphere = AutoMovieGeometryMath.prepareDelaunayCircumscribes(tet, [0, 1, 2, 3]);
    tet[1]!.x = 999;
    assert.equal(inSphere({ x: 0.5, y: 0.5, z: 0.5 }), true);
    assert.equal(inSphere({ x: 5, y: 5, z: 5 }), false);

    // 7. Convex hull 2D: N=32/64 prepared reuse, logarithmic interior check, facing-edge distance, edit/undo.
    const makeRing = (n: number, r: number, cx: number = 0): IAutoMovieVector3[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (2 * Math.PI * i) / n;
        return { x: cx + r * Math.cos(a), y: 0, z: r * Math.sin(a) };
      });
    const hullReader = AutoMovieGeometryMath.prepareConvexHull2D();
    const ring32 = makeRing(32, 10);
    const hull32 = hullReader(ring32);
    assert.equal(hull32.length, 32);
    const inHull = AutoMovieGeometryMath.preparePointInHull(hull32);
    const distHull = AutoMovieGeometryMath.preparePointHullDistance(hull32);
    assert.equal(inHull({ x: 0, y: 0, z: 0 }), true);
    assert.equal(inHull({ x: 11, y: 0, z: 0 }), false);
    assert.equal(distHull({ x: 0, y: 0, z: 0 }), 0);
    assert.ok(Math.abs(distHull({ x: 15, y: 0, z: 0 }) - 5) <= 1e-12);
    // Extreme scale 2^300 point-hull distance and 2-hull separation.
    const s300 = 2 ** 300;
    const sqBig = [
      { x: 0, y: 0, z: 0 },
      { x: s300, y: 0, z: 0 },
      { x: s300, y: 0, z: s300 },
      { x: 0, y: 0, z: s300 },
    ];
    assert.ok(Math.abs(AutoMovieGeometryMath.preparePointHullDistance(sqBig)({ x: 4 * s300, y: 0, z: 0.5 * s300 }) / s300 - 3) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryMath.hullDistance2D(ring32, makeRing(32, 10, 25)) - 5) <= 1e-12);

    // 8. QP symbolic reuse (prepareQuadraticFactor), AMD fill ordering, ISimplexCharge work metering, mesh partition isolation.
    const arrowRows = Array.from({ length: 12 }, (_, i) => ({
      indices: i === 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [0, i],
      weights: i === 0 ? Array<number>(12).fill(1) : [1, 1],
      lower: null,
      upper: 10,
    }));
    const arrowConic = AutoMovieGeometryMath.createQuadraticConicProgram(
      AutoMovieGeometryMath.assembleQuadraticProgram({
        diagonal: Array<number>(12).fill(2),
        linear: Array<number>(12).fill(-1),
        rows: arrowRows,
      }),
    );
    const amdOrder = AutoMovieGeometryMath.orderQuadraticMatrix(arrowConic);
    assert.equal(amdOrder.length, arrowConic.n + arrowConic.m);
    // Dense hub column 0 should be ordered late by AMD (after sparse degree-2 variables), not first.
    const hubPos = amdOrder.indexOf(0);
    assert.ok(hubPos > 0, `AMD should defer dense hub column 0, got position ${hubPos}`);

    const bindSym = AutoMovieGeometryMath.prepareQuadraticFactor(arrowConic);
    const f1 = bindSym(arrowConic);
    const f2 = bindSym(arrowConic);
    assert.ok(f1.update(new Float64Array(arrowConic.m).fill(1)) !== undefined);
    assert.ok(f2.update(new Float64Array(arrowConic.m).fill(2)) !== undefined);

    let chargedWork = 0;
    const metered = AutoMovieGeometryMath.minimizeSimplexQuadratic<IAutoMovieConstraintError>(
      2,
      [
        { indices: [0], values: [1], offset: 0 },
        { indices: [1], values: [1], offset: 0 },
      ],
      1e-9,
      { maxIterations: 200, maxEntries: 1000, maxWork: 100000 },
      {
        charge: (work: number): IAutoMovieResult<null, IAutoMovieConstraintError> => {
          chargedWork += work;
          return { success: true, value: null };
        },
      },
    );
    assert.equal(metered.success, true);
    assert.ok(chargedWork > 0);

    // Mesh partition matcher snapshots reference arrays cleanly against mutation.
    const mutableIndices: number[] = [0, 1, 2];
    const meshRef: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: mutableIndices,
      normals: null,
      uvs: null,
      skin: null,
    };
    const partMatcher = AutoMovieGeometryMath.createMeshPhysicalPartitionMatcher(meshRef);
    const cloneRef: IAutoMovieMesh = { ...meshRef, indices: [0, 1, 2] };
    mutableIndices[1] = 2;
    assert.equal(partMatcher(cloneRef), true);
    assert.equal(partMatcher(meshRef), false);
    const edgeKey = AutoMovieGeometryMath.createMeshEdgeKey(64);
    assert.equal(edgeKey(2, 5), 2 * 64 + 5);
  });
});

test("scalar controls cover the norm dispatch, overflow filter and curvature domain", () => {
  const api = AutoMovieGeometryMath;
  assert.ok(Number.isNaN(api.clampUnitInterval(NaN)));
  assert.equal(api.fitsBinary64Product(NaN, 1), false);
  assert.equal(api.fitsBinary64Product(Number.MIN_VALUE, 0.5), true);
  assert.equal(api.fitsBinary64Product(Number.MIN_VALUE, Number.MAX_VALUE), true);
  for (const length of [0, -1])
    assert.throws(() => api.pinnedElasticaCurvature(0.5, length), RangeError);
  for (const n of [1, 4, 5, 10]) {
    let reads = 0;
    const input = new Proxy(Array<number>(n).fill(3), {
      get(row, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(row, key, receiver);
      },
    });
    assert.equal(api.norm(input), 3 * Math.sqrt(n));
    assert.equal(reads, n <= 4 ? n : 2 * n);
  }
});

test("scalar controls compare I0 with the angular integral and near-flat signed volumes with base times height", () => {
  const api = AutoMovieGeometryMath;
  for (const x of [20, 350, 650, 700]) {
    // Periodic trapezoidal quadrature after extracting the largest exponential.
    const n = 4096;
    let sum = 0;
    for (let i = 0; i < n; ++i)
      sum += Math.exp(-2 * x * Math.sin(Math.PI * i / n) ** 2);
    const expected = Math.exp(x) * (sum / n);
    for (const sign of [-1, 1])
      assert.ok(Math.abs(api.kaiserBesselI0(sign * x) / expected - 1) < 2e-14);
  }
  for (const h of [0, 2 ** -48, -(2 ** -48), 2 ** -52]) {
    // The first two edges lie on z=x+y, with cross product (-1,-1,1).
    const points = [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 1 },
      { x: 0, y: 1, z: 1 }, { x: 0.25, y: 0.75, z: 1 + h },
    ];
    assert.ok(api.delaunayVolume(points, [0, 1, 2, 3]) === h);
    assert.ok(api.delaunayVolume(points, [0, 2, 1, 3]) === -h);
  }
});

test("scalar controls skip welding on rewiring and bound neighbouring cell probes", () => {
  const api = AutoMovieGeometryMath;
  const mesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2], normals: null, uvs: null, skin: null,
  };
  const accepts = api.createMeshPhysicalPartitionMatcher(mesh);
  let reads = 0;
  const positions = new Proxy(mesh.positions, {
    get(row, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(row, key, receiver);
    },
  });
  assert.equal(accepts({ ...mesh, positions, indices: [1, 0, 2] }), false);
  assert.equal(reads, 0);
  assert.equal(accepts({ ...mesh, positions }), true);
  assert.ok(reads > 0);
  for (const n of [32, 64]) {
    const xyz = Array.from({ length: n }, (_, i) => [i, i, -i]).flat();
    let lookups = 0;
    const imul = Math.imul;
    try {
      Math.imul = (left, right) => {
        if (right === 0xc2b2ae35) ++lookups;
        return imul(left, right);
      };
      const welded = api.weldMeshVertices(xyz);
      assert.equal(welded.labels.length, n);
    } finally {
      Math.imul = imul;
    }
    assert.ok(lookups >= n && lookups <= 8 * n, String(lookups));
  }
});

test("scalar controls retain strict segment boundaries and reuse matrix pivots", () => {
  const api = AutoMovieGeometryMath;
  const origin = { x: 0, y: 0, z: 0 };
  const below = api.prepareSegmentSegmentDistanceBelow(1);
  const sqrt = Math.sqrt;
  const abs = Math.abs;
  let roots = 0;
  let comparisons = 0;
  const matrix = [[4, 1, 0], [1, 3, 1], [0, 1, 2]];
  try {
    Math.sqrt = (x) => { ++roots; return sqrt(x); };
    for (const y of [0.5, 1, 1 + Number.EPSILON, 2]) {
      const point = { ...origin, y };
      const witness = api.closestPointsBetweenSegments(origin, origin, point, point);
      assert.equal(api.segmentSegmentDistance(origin, origin, point, point), witness.distance);
      roots = 0;
      assert.equal(below(origin, origin, point, point), y < 1);
      // Two points have no segment parameters to solve. Only a tie needs a norm.
      assert.equal(roots, abs(y - 1) <= Number.EPSILON ? 1 : 0);
      // A real segment adds one initial distance before its endpoint wins.
      roots = 0;
      assert.equal(below(origin, { ...origin, x: 1 }, point, point), y < 1);
      assert.equal(roots, abs(y - 1) <= Number.EPSILON ? 2 : 1);
    }
    Math.abs = (x) => { ++comparisons; return abs(x); };
    const solve = api.prepareLinearSystem(matrix)!;
    const pivots = comparisons;
    assert.ok(pivots > 0);
    for (const rhs of [[1, 2, 3], [3, 1, -1]]) {
      comparisons = 0;
      const prepared = solve(rhs);
      const reused = comparisons;
      comparisons = 0;
      const fresh = api.prepareLinearSystem(matrix)!(rhs);
      assert.equal(comparisons - reused, pivots);
      assert.deepEqual(prepared, fresh);
    }
  } finally {
    Math.sqrt = sqrt;
    Math.abs = abs;
  }
});

test("orientation separates range loss from ordinary cancellation", () => {
  const area = AutoMovieGeometryMath.orient2d;
  const max = Number.MAX_VALUE;
  const min = Number.MIN_VALUE;
  const origin = [0, 0];
  // Both products overflow, but their difference is half the largest double.
  assert.equal(area(origin, [max, max], [1.5, 2]), max / 2);
  assert.equal(area(origin, [max, max], [2, 1.5]), -max / 2);
  assert.equal(area(origin, [max, max], [2, 2]), 0);
  // A span of twice MAX is out of range before multiplication by MIN.
  assert.equal(area([-max, 0], [max, 0], [0, min]), 2 * (max * min));
  assert.equal(area(origin, [max, max], [-1, 1]), Infinity);
  assert.equal(area(origin, [max, max], [1, -1]), -Infinity);
  assert.equal(area(origin, [max, 0], [0, 2]), Infinity);
  assert.equal(area(origin, [min, 0], [0, 3]), 3 * min);
  assert.equal(area(origin, [min, 0], [0, min]), min);
  assert.equal(area(origin, [min, 0], [0, -min]), -min);
  // (1 + e)(1 - e) rounds to 1. Neither product loses range.
  const e = Number.EPSILON;
  assert.equal(area(origin, [1 + e, 1], [1, 1 - e]), 0);
});

test("orientation retains sign through overflowing differences and underflowing products", () => {
  for (const m of [Number.MAX_VALUE, Number.MIN_VALUE]) {
    assert.ok(AutoMovieGeometryMath.orient2d([-m, 0], [m, 0], [0, m]) > 0);
    assert.ok(AutoMovieGeometryMath.orient2d([m, 0], [-m, 0], [0, m]) < 0);
    assert.equal(AutoMovieGeometryMath.orient2d([-m, 0], [m, 0], [0, 0]), 0);
  }
});
