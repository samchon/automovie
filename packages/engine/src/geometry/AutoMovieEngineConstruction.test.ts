import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftWorldJetLocal,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("AutoMovieEngineConstruction.loftWorldJet", () => {
  const local: IAutoMovieLoftWorldJetLocal = {
    p: [2, 3],
    s: [5, 7],
    t: [17, 19],
    ss: [11, 13],
    st: [23, 29],
    tt: [31, 37],
  };
  const frame: number[][] = [
    [10, 20, 30, 1, 0, 0, 0, 0, 1],
    [1, 2, 3, 0, 2, 0, 0, 3, 0],
    [4, 5, 6, 0, 0, 5, 7, 0, 0],
  ];

  test("places all six jet vectors using the moving-frame product rule", () => {
    assert.deepEqual(AutoMovieEngineConstruction.loftWorldJet(local, frame), {
      p: [12, 20, 33],
      s: [6, 15, 10],
      t: [17, 0, 19],
      ss: [36, 67, 29],
      st: [23, 91, 29],
      tt: [31, 0, 37],
    });
  });

  test("refuses overflowing placement and propagates a required coordinate error", () => {
    const scaled: number[][] = frame.map((row: number[]): number[] => [...row]);
    scaled[0]![3] = 2;
    assert.throws(
      () => AutoMovieEngineConstruction.loftWorldJet(
        { ...local, t: [Number.MAX_VALUE, 19] }, scaled,
      ),
      /The world total2 overflows binary64/,
    );
    const marker: Error = new Error("phase coordinate");
    const t: AutoMovieVector2Tuple = [...local.t];
    Object.defineProperty(t, 1, {
      get(): never {
        throw marker;
      },
    });
    assert.throws(
      () => AutoMovieEngineConstruction.loftWorldJet({ ...local, t }, frame),
      (error: unknown): boolean => error === marker,
    );
  });
});

describe("AutoMovieEngineConstruction solid chart", () => {
  test("orients a determinant of minus one after cancellation and binary rescaling", () => {
    const orient = AutoMovieEngineConstruction.orientSolidChart;
    // N(N-2) - (N-1)^2 = -1 exactly before rescaling.
    const n: number = 2 ** 53 - 1;
    for (const scale of [2 ** -300, 1, 2 ** 300]) {
      const a: AutoMovieVector2Tuple = [0, 0];
      const b: AutoMovieVector2Tuple = [n * scale, (n - 1) * scale];
      const c: AutoMovieVector2Tuple = [(n - 1) * scale, (n - 2) * scale];
      assert.equal(orient(a, b, c), -1);
      assert.equal(orient(b, c, a), -1);
      assert.equal(orient(a, c, b), 1);
      assert.equal(orient(a, [b[1], b[0]], [c[1], c[0]]), 1);
    }
    const point: AutoMovieVector2Tuple = [0, 0];
    const reads: [number, number] = [0, 0];
    for (const index of [0, 1] as const)
      Object.defineProperty(point, index, {
        get(): number {
          reads[index]++;
          return 0;
        },
      });
    assert.equal(orient(point, [n, n - 1], [n - 1, n - 2]), -1);
    assert.deepEqual(reads, [1, 1]);
  });

  test("orients axis, collinear, and extreme triangles by their exact signs", () => {
    const m: number = Number.MIN_VALUE;
    const max: number = Number.MAX_VALUE;
    const cases: [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple, number][] = [
      [[0, 0], [2, 0], [1, 1], 1],
      [[0, 0], [0, 2], [1, 1], -1],
      [[1, 1], [3, 4], [-2, 5], 1],
      [[0, 0], [2, 2], [1, 1], 0],
      [[2, 3], [2, 3], [-1, 5], 0],
      [[0, 0], [m, m], [2 * m, m], -1],
      [[m, m], [3 * m, 2 * m], [2 * m, 3 * m], 1],
      [[-max, -max], [max, max], [0, 1], 1],
      [[-max, -max], [max, max], [0, -1], -1],
    ];
    for (const [a, b, c, sign] of cases)
      assert.equal(AutoMovieEngineConstruction.orientSolidChart(a, b, c), sign);
  });

  test("distinguishes the centre and boundary of a circle at representable scales", () => {
    for (const radius of [8 * Number.MIN_VALUE, 1, Number.MAX_VALUE]) {
      const a: AutoMovieVector2Tuple = [-radius, -radius];
      const b: AutoMovieVector2Tuple = [radius, -radius];
      const c: AutoMovieVector2Tuple = [radius, radius];
      assert.equal(AutoMovieEngineConstruction.orientSolidChart(a, b, c), 1);
      assert.equal(AutoMovieEngineConstruction.incircleSolidChart(a, b, c, [0, -0]), 1);
      assert.equal(AutoMovieEngineConstruction.incircleSolidChart(c, b, a, [0, 0]), -1);
      assert.equal(AutoMovieEngineConstruction.incircleSolidChart(a, b, c, [-radius, radius]), 0);
    }
  });

  test("finds an interior mesh probe when one edge corridor is a single ULP wide", () => {
    const upper: number = 1 + 2 ** -52;
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 1, 2, 3], lifts: [0, 0, 0, 0], winding: 0,
    };
    for (const sliver of [false, true]) {
      const vertices = new Map<number, AutoMovieVector2Tuple>([
        [0, [0, 1]], [1, [1, 1]], [2, [1, 2]], [3, [0, 2]],
      ]);
      const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [
        { a: 0, b: 1, turn: 0 },
        { a: 1, b: 2, turn: 0 },
        { a: 2, b: 3, turn: 0 },
        { a: 3, b: 0, turn: 0 },
      ];
      if (sliver) {
        vertices.set(4, [0.25, upper]);
        vertices.set(5, [0.75, upper]);
        edges.push({ a: 4, b: 5, turn: 0 });
      }
      const probe = AutoMovieEngineConstruction.probeSolidMesh(vertices, edges, walk, undefined);
      if (!probe.success) assert.fail(probe.reason);
      const [x, y] = probe.value;
      assert.ok(x > 0 && x < 1 && y > 1 && y < 2);
      if (sliver && x >= 0.25 && x <= 0.75) assert.ok(y > upper);
    }
  });
});

function closeRoots(actual: readonly number[], expected: readonly number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, index: number): void => {
    assert.ok(Math.abs(value - expected[index]!) <= tolerance, `root ${index}: ${value}`);
  });
}

describe("AutoMovieEngineConstruction view roots", () => {
  // (t - 0.2)(t - 0.5)(t - 0.9)
  const cubic: number[] = [-0.09, 0.73, -1.6, 1];

  test("finds simple and tangent polynomial roots in the open unit interval", () => {
    const roots = AutoMovieEngineConstruction.rootsViewPolynomial;
    closeRoots(roots(cubic), [0.2, 0.5, 0.9], 1e-12);
    closeRoots(roots([-1, 2]), [0.5], 1e-15);
    closeRoots(roots([0.25, -1, 1]), [0.5], 1e-7);
    for (const coefficients of [[-2, 1], [0, 1], [-1, 1], [3], [0, 0]])
      assert.deepEqual(roots(coefficients), []);
    assert.throws(() => roots(new Array<number>(11).fill(1)), /at most ten coefficients/);
  });

  test("finds sine crossings and tangencies within the requested subinterval", () => {
    const roots = AutoMovieEngineConstruction.rootsViewSinPolynomial;
    const cases: [number[], number, number, readonly [number, number], number[]][] = [
      [[-0.5], Math.PI, 1, [0, 1], [1 / 6, 5 / 6]],
      [[-0.5], Math.PI, 1, [0, 0.5], [1 / 6]],
      [[-1], Math.PI, 1, [0, 1], [0.5]],
      [cubic, 1, 0, [0.3, 1], [0.5, 0.9]],
    ];
    for (const [coefficients, span, amplitude, interval, expected] of cases) {
      const result = roots(coefficients, 0, span, amplitude, interval);
      if (!result.success) assert.fail(result.reason);
      closeRoots(result.value, expected, 1e-12);
    }
    for (const bad of [roots([1], 1, 3, 1), roots([1], 0, 1, 1, [0.6, 0.2])]) {
      if (bad.success) assert.fail("invalid angular interval was accepted");
      assert.match(bad.reason, /increasing angular subinterval/);
    }
  });
});
