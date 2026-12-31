import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveGrid64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { restrictBernsteinVector } from "../../bernstein-polynomials/restrictBernsteinVector";
import { quarterArcSpan } from "../../test/engine/quarterArcSpan";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { tessellate } from "./tessellate";

// Straight 3 mm paths along x at height z: the grid of two is the flat 3 by 1 mm strip.
const path = (z: number, scale: number = 1): IAutoMovieCubicBezierCurve64 => ({
  type: "cubicBezier",
  name: `path-${z}`,
  closed: false,
  unit: "mm",
  phaseUnit: "normalized",
  phaseIntervals: [1],
  spans: [
    [
      [0, 0, z],
      [scale, 0, z],
      [2 * scale, 0, z],
      [3 * scale, 0, z],
    ],
  ],
});
// Straight spans between the points, one phase width each.
const polyline = (
  name: string,
  points: readonly AutoMovieVector3Tuple[],
  phaseIntervals: number[] = [1],
): IAutoMovieCubicBezierCurve64 => ({
  ...path(0),
  name,
  phaseIntervals,
  spans: phaseIntervals.map((_: number, i: number): AutoMovieCubicBezierControls3 => {
    const start: AutoMovieVector3Tuple = points[i]!;
    const end: AutoMovieVector3Tuple = points[i + 1]!;
    const at = (share: number): AutoMovieVector3Tuple => [
      start[0] + (end[0] - start[0]) * share,
      start[1] + (end[1] - start[1]) * share,
      start[2] + (end[2] - start[2]) * share,
    ];
    return [at(0), at(1 / 3), at(2 / 3), [end[0], end[1], end[2]]];
  }),
});
const input: IAutoMovieCurveGrid64.IInput = {
  name: "curve-grid",
  topologyDomain: "curve-grid-instance",
  stations: [0, 1],
  paths: [path(0), path(1)],
  resolutionMm: 1,
  guides: [0, 1],
  maxVertices: 128,
};
const area = (positions: ArrayLike<number>, indices: ArrayLike<number>): number => {
  let sum: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k: number): number[] => [0, 1, 2].map((a: number): number => positions[3 * indices[t + k]! + a]!));
    const u: number[] = [0, 1, 2].map((k: number): number => b![k]! - a![k]!);
    const v: number[] = [0, 1, 2].map((k: number): number => c![k]! - a![k]!);
    sum += AutoMovieGeometryMath.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
  }
  return sum;
};

describe("tessellate", () => {
  test("preserves a constant coordinate through both directions of a translated grid", () => {
    const paths: IAutoMovieCubicBezierCurve64[] = [0, 3].map((z) => ({
      ...path(z),
      spans: [[[0, 90, z], [1, 90, z], [2, 90, z], [3, 90, z]]],
    }));
    const result = tessellate({ ...input, paths, guides: [0, 0.1, 0.3, 1] });
    assert.ok(result.success);
    const { positions } = result.value.mesh;
    for (let i: number = 1; i < positions.length; i += 3)
      assert.equal(positions[i], 0.09);
  });

  test("covers the flat strip exactly, in metres, from path start to end and station to station", () => {
    const result = tessellate(input);
    assert.ok(result.success);
    const out = result.value;
    assert.equal(out.counts.paths, 2);
    assert.equal(out.counts.inputSpans, 2);
    assert.equal(out.counts.triangles, out.mesh.indices!.length / 3);
    assert.equal(out.counts.omittedZeroAreaTriangles, 0);
    assert.ok(Math.abs(area(out.mesh.positions, out.mesh.indices!) - 3e-6) < 1e-18);
    for (let i: number = 0; i < out.mesh.positions.length; i += 3) {
      const [x, y, z] = out.mesh.positions.slice(i, i + 3);
      assert.ok(x! >= 0 && x! <= 0.003 + 1e-18 && y === 0 && z! >= 0 && z! <= 0.001 + 1e-18, `${i}`);
    }
    // Every face of the strip turns to one side of its plane y = 0, and so does every normal.
    const [a, b, c] = [0, 1, 2].map((k: number) => out.mesh.positions.slice(3 * out.mesh.indices![k]!, 3 * out.mesh.indices![k]! + 3));
    const side: number = Math.sign((b![2]! - a![2]!) * (c![0]! - a![0]!) - (b![0]! - a![0]!) * (c![2]! - a![2]!));
    out.mesh.normals!.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - (i % 3 === 1 ? side : 0)) < 1e-15, `normal ${i}: ${value}`),
    );
    assert.deepEqual([out.parameters.path[0], out.parameters.path.at(-1)], [0, 1]);
    assert.deepEqual([out.parameters.station[0], out.parameters.station.at(-1)], [0, 1]);
    assert.equal(out.construction.units, "m");
  });

  test("follows a quarter cylinder as closely as the square of the spacing, in any direction and size", () => {
    // Six times the largest second difference of the controls bounds the second derivative by 2.76 R.
    // The controls are 1.737 R long, so a spacing h gives at least 1.737 R / h chords, and a chord
    // misses the cubic by at most 2.76 R (h / 1.737 R)^2 / 8 = 0.1144 h^2 / R.
    for (const radius of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES)
        for (const share of [0.4, 0.1]) {
          const paths: IAutoMovieCubicBezierCurve64[] = [0, radius].map((y) => {
            const [a, b, c, d] = quarterArcSpan(radius, y).map(turn);
            return { ...path(y), spans: [[a!, b!, c!, d!]] };
          });
          const result = tessellate({ ...input, paths, resolutionMm: share * radius, maxVertices: 4096 });
          assert.ok(result.success);
          const { positions, indices } = result.value.mesh;
          const at = (i: number): AutoMovieVector3Tuple =>
            back([1000 * positions[3 * i]!, 1000 * positions[3 * i + 1]!, 1000 * positions[3 * i + 2]!]);
          for (let t: number = 0; t < indices!.length; t += 3)
            for (const [x, y, z] of sampleSimplex([at(indices![t]!), at(indices![t + 1]!), at(indices![t + 2]!)])) {
              const miss: number = Math.abs(AutoMovieGeometryMath.hypot(x, z) - radius);
              assert.ok(miss <= (0.1144 * share * share + 2.73e-4 + 1e-12) * radius, `${miss} of ${radius}`);
              assert.ok(y >= -1e-12 * radius && y <= (1 + 1e-12) * radius, `${y} of ${radius}`);
            }
        }
  });

  test("refuses unnamed grids, unmatched paths and missing budgets", () => {
    for (const [bad, message] of [
      [{ name: " " }, /Named grid and physical instance domain required/],
      [{ topologyDomain: " " }, /Named grid and physical instance domain required/],
      [{ stations: [0] }, /Corresponding station paths required/],
      [{ paths: [path(0)], stations: [0] }, /Corresponding station paths required/],
      [{ resolutionMm: 0 }, /Positive spacing and vertex budget required/],
      [{ maxVertices: 3 }, /Positive spacing and vertex budget required/],
      [{ stations: [1, 1] }, /Increasing station coordinates required/],
      [{ guides: [2] }, /Normalized guide coordinates required/],
      [{ guides: [-0.1] }, /Normalized guide coordinates required/],
      [{ stationSamples: [2] }, /Additional station samples must lie inside the supported chart/],
      [{ paths: [{ ...path(0), closed: true }, path(1)] }, /Open normalized millimetre cubic paths required/],
      [{ paths: [{ ...path(0), phaseUnit: "mm" }, path(1)] }, /Open normalized millimetre cubic paths required/],
    ] as [Partial<IAutoMovieCurveGrid64.IInput>, RegExp][])
      refuses(tessellate({ ...input, ...bad }), message);
  });

  test("refuses a periodic grid without a complete period", () => {
    const periodic: IAutoMovieCurveGrid64.IInput = { ...input, paths: [path(0), path(1), path(2)], stations: [0, 1, 2] };
    for (const period of [0, 2])
      refuses(tessellate({ ...periodic, period }), /Explicit complete station period required/);
    refuses(tessellate({ ...input, period: 3 }), /Corresponding station paths required/);
  });

  test("refuses sampling beyond the vertex budget", () => {
    refuses(tessellate({ ...input, resolutionMm: 0.001, maxVertices: 8 }), /exceeds vertex budget/);
  });

  test("omits triangles whose area overflows and leaves their normals empty", () => {
    const result = tessellate({ ...input, paths: [path(0, 1e200), path(1e200, 1e200)], resolutionMm: 1e200 });
    assert.ok(result.success);
    const large = result.value;
    assert.ok(large.counts.omittedZeroAreaTriangles > 0);
    assert.equal(large.mesh.indices!.length, 0);
    assert.ok(large.mesh.normals!.every((value: number): boolean => value === 0));
  });

  test("hoists station lookups and row polynomials across path samples on fine grids (NM3)", () => {
    let stationReads: number = 0;
    const rawStations: number[] = [0, 1, 2];
    const trackedStations: number[] = new Proxy(rawStations, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) stationReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const gridInput: IAutoMovieCurveGrid64.IInput = {
      name: "fine-grid",
      topologyDomain: "fine-domain",
      stations: trackedStations,
      paths: [path(0), path(1), path(2)],
      resolutionMm: 0.25,
      guides: [0, 0.5, 1],
      maxVertices: 4096,
    };
    const result = tessellate(gridInput);
    assert.ok(result.success);
    const out = result.value;
    assert.ok(Math.abs(area(out.mesh.positions, out.mesh.indices!) - 6e-6) < 1e-16);
    assert.equal(out.boundaries.pathStart.positions.length, out.parameters.station.length);
    assert.equal(out.boundaries.stationFirst.positions.length, out.parameters.path.length);
    // Must read stations only during setup, not per boundary vertex (100+ reads before).
    assert.ok(
      stationReads <= 12,
      `expected <= 12 station array reads, got ${stationReads}`,
    );
  });

  test("samples every original span boundary and keeps the spacing on uneven phases", () => {
    // The first path covers 9 of its 10 mm in a tenth of its phase.
    const paths: IAutoMovieCubicBezierCurve64[] = [
      polyline("a", [[0, 0, 0], [9, 0, 0], [10, 0, 0]], [0.1, 0.9]),
      polyline("b", [[0, 0, 5], [5, 0, 5], [10, 0, 5]], [1 / 3, 2 / 3]),
      polyline("c", [[0, 4, 6], [10, 4, 6]]),
    ];
    const resolutionMm: number = 0.5;
    const result = tessellate({ ...input, paths, stations: [0, 1, 1.5], resolutionMm, maxVertices: 100000 });
    assert.ok(result.success);
    const { parameters, mesh } = result.value;
    for (const boundary of [0, 0.1, 1 / 3, 1]) assert.ok(parameters.path.includes(boundary), `${boundary}`);
    assert.equal(result.value.counts.commonSpans, 3);
    const columns: number = parameters.path.length;
    const at = (row: number, column: number): number[] =>
      Array.from(mesh.positions.slice(3 * (row * columns + column), 3 * (row * columns + column) + 3));
    const gap = (a: number[], b: number[]): number =>
      AutoMovieGeometryMath.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
    const limit: number = 0.001 * resolutionMm * (1 + 1e-12);
    for (let row: number = 0; row < parameters.station.length; ++row)
      for (let column: number = 0; column < columns; ++column) {
        if (column > 0) assert.ok(gap(at(row, column - 1), at(row, column)) <= limit, `path ${row}, ${column}`);
        if (row > 0) assert.ok(gap(at(row - 1, column), at(row, column)) <= limit, `station ${row}, ${column}`);
      }
    followsMeshRows(result.value, [0, 1, 1.5]);
  });

  test("takes three samples of a straight 3 mm path at 1 mm", () => {
    const result = tessellate(input);
    assert.ok(result.success);
    assert.deepEqual(result.value.parameters.path, [0, 1 / 3, 2 / 3, 1]);
  });

  test("closes a periodic grid without a repeated row and fits a budget of exactly its vertices", () => {
    const periodic: IAutoMovieCurveGrid64.IInput = {
      ...input,
      stations: [0, 1, 2],
      period: 3,
      paths: ([[0, 0], [10, 0], [0, 10]] as const).map(([y, z], i: number) =>
        polyline(`side-${i}`, [[0, y, z], [3, y, z]]),
      ),
      resolutionMm: 2,
      maxVertices: 4096,
    };
    const result = tessellate(periodic);
    assert.ok(result.success);
    const { parameters, counts, mesh, boundaries } = result.value;
    const [rows, columns] = [parameters.station.length, parameters.path.length];
    assert.ok(parameters.station.every((station: number): boolean => station < 3));
    assert.equal(counts.vertices, rows * columns);
    assert.equal(counts.triangles + counts.omittedZeroAreaTriangles, 2 * rows * (columns - 1));
    assert.deepEqual(boundaries.stationLast, boundaries.stationFirst);
    followsMeshRows(result.value, [0, 1, 2]);
    const exact = tessellate({ ...periodic, maxVertices: counts.vertices });
    assert.ok(exact.success);
    assert.deepEqual(exact.value.mesh.positions, mesh.positions);
    refuses(tessellate({ ...periodic, maxVertices: counts.vertices - 1 }), /exceeds vertex budget/);
  });

  test("refuses station widths that overflow or round away", () => {
    const wide = tessellate({ ...input, stations: [-Number.MAX_VALUE, Number.MAX_VALUE] });
    refuses(wide, /Station intervals must have representable widths/);
    assert.equal(!wide.success && wide.errors[0]!.path, "$input.stations");
    // Adjacent numbers are 2 apart there, so the end of the period rounds down to the last station.
    const start: number = 2 ** 53;
    const closed = tessellate({
      ...input, stations: [start, start + 2, start + 4], period: 5, paths: [path(0), path(1), path(2)],
    });
    refuses(closed, /Station intervals must have representable widths/);
    assert.equal(!closed.success && closed.errors[0]!.path, "$input.period");
  });

  test("names the interval whose secant or end slope leaves binary64", () => {
    const big: number = Number.MAX_VALUE;
    const steep: RegExp = /Path changes per station unit must be representable/;
    const row = (name: string, y: number): IAutoMovieCubicBezierCurve64 => polyline(name, [[0, y, 0], [3, y, 0]]);
    const bent = (name: string, z: number): IAutoMovieCubicBezierCurve64 =>
      polyline(name, [[0, 0, 0], [1, 0, 0], [2, 0, z]], [0.5, 0.5]);
    // The last case changes by 2^480 mm. Its open secants are 2^981, and the closing one is 2^1032.
    const far: number = 2 ** 480;
    for (const [patch, address, interval] of [
      [{ stations: [-1, 0, 1e-310], paths: [row("a", 0), row("b", 1), row("c", 2)] }, "$input.stations", 1],
      [{ stations: [0, 1e-310], paths: [bent("a", 0), bent("b", 1)] }, "$input.stations", 0],
      // Secants of 0.9 and 0.1 of the limit give an end slope of 1.5 * 0.9 - 0.5 * 0.1 = 1.3.
      [{ stations: [0, 1, 2], paths: [row("a", 0), row("b", 0.9 * big), row("c", big)] }, "$input.stations", 0],
      [{ stations: [0, 1, 2], paths: [row("a", 0), row("b", 0.1 * big), row("c", big)] }, "$input.stations", 1],
      [
        {
          stations: [-(2 ** -500), -(2 ** -501), 0],
          period: 2 ** -500 + 2 ** -552,
          paths: [row("a", 0), row("b", far), polyline("c", [[0, 0, far], [3, 0, far]])],
        },
        "$input.period",
        2,
      ],
    ] as [Partial<IAutoMovieCurveGrid64.IInput>, string, number][]) {
      const result = tessellate({ ...input, ...patch });
      refuses(result, steep);
      if (result.success) return;
      assert.equal(result.errors[0]!.path, address);
      const value = result.errors[0]!.value as { interval: number; paths: string[] };
      const names: string[] = patch.paths!.map(({ name }): string => name);
      assert.equal(value.interval, interval);
      assert.deepEqual(value.paths, [names[interval], names[(interval + 1) % names.length]]);
    }
  });

  test("keeps partials over widths whose reciprocal overflows and refuses a path partial that overflows", () => {
    // The paths rise by 2^-1000 mm over a station width of 2^-1030, and their first span covers
    // 3 * 2^-1000 mm in a phase of 2^-1030.
    const tiny: number = 2 ** -1030;
    const step: number = 2 ** -1000;
    const phases: number[] = [tiny, 1];
    const result = tessellate({
      ...input,
      stations: [0, tiny],
      paths: [
        polyline("a", [[0, 0, 0], [3 * step, 0, 0], [3, 0, 0]], phases),
        polyline("b", [[0, 0, step], [3 * step, 0, step], [3, 0, step]], phases),
      ],
    });
    assert.ok(result.success);
    const { stationFirst, pathStart } = result.value.boundaries;
    const near = (actual: number, expected: number): void =>
      assert.ok(Math.abs(actual / expected - 1) <= 1e-12, `${actual} of ${expected}`);
    for (const partial of stationFirst.stationPartials) near(partial[2], 0.001 * 2 ** 30);
    for (const partial of pathStart.pathPartials) near(partial[0], 0.003 * 2 ** 30);

    // Partials are in metres. A first span of 1 mm gives 0.001 * 2^1030, which is 2^6 * 0.001 = 0.064 of 2^1024.
    // A span of 32 mm gives 2.048 of it.
    const covering = (distance: number) => tessellate({
      ...input,
      resolutionMm: distance,
      paths: [0, 1].map((z: number) =>
        polyline(`path-${z}`, [[0, 0, z], [distance, 0, z], [2 * distance, 0, z]], phases),
      ),
    });
    const kept = covering(1);
    assert.ok(kept.success);
    for (const partial of kept.value.boundaries.pathStart.pathPartials) near(partial[0], 0.064 * 2 ** 1023 * 2);
    const refused = covering(32);
    refuses(refused, /Path partials must be representable/);
    if (refused.success) return;
    assert.equal(refused.errors[0]!.path, "$input.paths");
    assert.deepEqual(refused.errors[0]!.value, { span: [0, tiny], station: 0 });
  });

  test("keeps faces whose rounded area vanishes and draws none along a line", () => {
    const small = tessellate({ ...input, paths: [path(0, 1e-200), path(1e-200, 1e-200)], resolutionMm: 1e-200 });
    assert.ok(small.success);
    const cells = ({ parameters }: IAutoMovieCurveGrid64.IResult): number =>
      (parameters.station.length - 1) * (parameters.path.length - 1);
    assert.equal(small.value.counts.omittedZeroAreaTriangles, 0);
    assert.equal(small.value.counts.triangles, 2 * cells(small.value));
    assert.ok(small.value.counts.minimumTriangleAreaMm2 > 0);
    // Every vertex keeps the ratio 1 : 2 : 4 exactly.
    const line = tessellate({
      ...input,
      paths: [polyline("a", [[0, 0, 0], [3, 6, 12]]), polyline("b", [[1, 2, 4], [4, 8, 16]])],
      resolutionMm: 5,
    });
    assert.ok(line.success);
    assert.equal(line.value.counts.triangles, 0);
    assert.equal(line.value.counts.omittedZeroAreaTriangles, 2 * cells(line.value));
  });

  test("divides a path span once per seam however many common spans it holds", () => {
    for (const count of [8, 16]) {
      let reads: number = 0;
      const controls: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
        [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]];
      const span = new Proxy(controls, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const points: AutoMovieVector3Tuple[] = Array.from({ length: count + 1 }, (_, i: number): AutoMovieVector3Tuple => [
        (3 * i) / count, 0, 1,
      ]);
      const result = tessellate({
        ...input,
        paths: [{ ...path(0), spans: [span] }, polyline("b", points, new Array<number>(count).fill(1 / count))],
        maxVertices: 4096,
      });
      assert.ok(result.success);
      assert.equal(result.value.counts.commonSpans, count);
      // Only the first cut reads the span itself, each control for one blend on either side.
      assert.ok(reads <= 8, `${reads}`);
      reads = 0;
      for (let i: number = 0; i < count; ++i)
        restrictBernsteinVector(span, i / count, (i + 1) / count);
      assert.ok(reads > 8, `${reads}`);
    }
  });

  test("keeps the spacing of a straight strip over a station width of two to the power 1023", () => {
    const width: number = 2 ** 1023;
    const result = tessellate({ ...input, stations: [0, width], paths: [path(0), path(3)] });
    assert.ok(result.success);
    const edge = result.value.boundaries.pathStart.positions;
    assert.equal(edge.length, 4);
    for (const [k, point] of edge.entries()) {
      assert.ok(Math.abs(point[2] - k * 0.001) <= 1e-18);
      assert.equal(result.value.parameters.station[k]! / width, k / 3);
    }
  });

  test("publishes the straight strip's boundary rate over the smallest station width", () => {
    const result = tessellate({
      ...input, stations: [0, Number.MIN_VALUE], paths: [path(0), path(3 * 2 ** -74)],
    });
    assert.ok(result.success);
    const expected: number = 0.003 * 2 ** 1000;
    for (const edge of [result.value.boundaries.stationFirst, result.value.boundaries.stationLast])
      for (const partial of edge.stationPartials)
        assert.ok(Math.abs(partial[2] / expected - 1) <= 1e-12);
  });
});

/** Every path's construction line is the mesh row of its own station. */
function followsMeshRows(result: IAutoMovieCurveGrid64.IResult, stations: readonly number[]): void {
  const columns: number = result.parameters.path.length;
  stations.forEach((station: number, j: number): void => {
    const row: number = result.parameters.station.indexOf(station);
    assert.ok(row >= 0, `${station}`);
    assert.deepEqual(
      result.construction.lines[j]!.points.flat(),
      result.mesh.positions.slice(3 * row * columns, 3 * (row + 1) * columns),
    );
  });
}

function refuses(result: ReturnType<typeof tessellate>, reason: RegExp): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.match(result.errors[0]!.reason, reason);
}
