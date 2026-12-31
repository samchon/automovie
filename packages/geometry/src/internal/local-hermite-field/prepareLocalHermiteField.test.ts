import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type { AutoMovieCubicBezierControls3, IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { AutoMovieGeometryCurve } from "../../geometry/curve/AutoMovieGeometryCurve";
import { prepareLocalHermiteField } from "./prepareLocalHermiteField";

/** The line P(u) = (3u, 0, z), as one span or as two halves. */
const line = (z: number, halves: boolean = false): IAutoMovieCubicBezierCurve64 => {
  const span = (from: number, to: number): AutoMovieCubicBezierControls3 => [
    [from, 0, z],
    [from + (to - from) / 3, 0, z],
    [from + (2 * (to - from)) / 3, 0, z],
    [to, 0, z],
  ];
  return {
    type: "cubicBezier",
    name: "station",
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals: halves ? [0.5, 0.5] : [1],
    spans: halves ? [span(0, 1.5), span(1.5, 3)] : [span(0, 3)],
  } as IAutoMovieCubicBezierCurve64;
};

describe("prepareLocalHermiteField", () => {
  // Paths at z = 2s over stations s = 0, 1, 2: dP/ds = (0, 0, 2) and dP/du = (3, 0, 0).
  const paths = [line(0), line(2), line(4)];

  test("matches cell controls to the linear jet over the smallest station width", () => {
    const unit: number = 2 ** -74;
    const field = prepareLocalHermiteField([0, Number.MIN_VALUE], [line(0), line(3 * unit)]);
    const grid = field.interval(0)[0]!.grid;
    assert.deepEqual(grid.map((row) => row[0]![2]), [0, unit, 2 * unit, 3 * unit]);
    assert.equal(field.station(0, 0).stationPartial[2], 3 * 2 ** 1000);
  });

  test("retains interval partitions while returning independent grids after edits and undo", () => {
    for (const stationInterpolation of ["quadratic", "ruled"] as const) {
      const prepare = (z: number) => AutoMovieGeometryCurve.planLocalHermite64({
        name: "rail", topologyDomain: "rail", stations: [0, 1, 2],
        paths: [line(0), line(z, true), line(4)], stationInterpolation,
        toleranceMm: 1, maxCellsPerInterval: 32, maxVerticesPerChunk: 64,
      });
      const original = prepare(2);
      const sort = vi.spyOn(Array.prototype, "sort");
      try {
        const first = original.plan(0);
        const builds = sort.mock.calls.length;
        assert.ok(builds > 0);
        assert.equal(first.cells.length, 2);
        const baseline = structuredClone(first);
        first.cells[0]!.grid[0]![0]![2] = 100;
        for (const z of [2, 3, 2]) {
          const fresh = prepare(z).plan(0);
          assert.equal(fresh.cells[0]!.grid[3]![0]![2], z);
          sort.mockClear();
          const repeat = original.plan(0);
          assert.equal(sort.mock.calls.length, 0);
          assert.deepEqual(repeat, baseline);
          if (z === 2) assert.deepEqual(repeat, fresh);
        }
      } finally {
        sort.mockRestore();
      }
    }
  });

  test("reads an interior quadratic station jet", () => {
    assert.deepEqual(prepareLocalHermiteField([0, 1, 2], paths).station(1, 0.5), {
      position: [1.5, 0, 2],
      pathPartial: [3, 0, 0],
      stationPartial: [0, 0, 2],
    });
  });

  test("reads an end station jet by the one-sided stencil", () => {
    // 1.5 * 2 - 0.5 * 2 = 2.
    assert.deepEqual(prepareLocalHermiteField([0, 1, 2], paths).station(0, 0).stationPartial, [0, 0, 2]);
  });

  test("reads a ruled station jet from the incident secant", () => {
    assert.deepEqual(prepareLocalHermiteField([0, 1, 2], paths, "ruled").station(2, 1), {
      position: [3, 0, 4],
      pathPartial: [3, 0, 0],
      stationPartial: [0, 0, 2],
    });
  });

  test("builds Hermite rows at thirds of a uniform station step", () => {
    // da = db = (0, 0, 2) over h = 1: rows at z = 0, 2/3, 4/3, 2.
    const cells = prepareLocalHermiteField([0, 1, 2], paths).interval(0);
    assert.equal(cells.length, 1);
    assert.equal(cells[0]!.u0, 0);
    assert.equal(cells[0]!.u1, 1);
    const rows: number[] = cells[0]!.grid.map((row) => row[0]![2]!);
    [0, 2 / 3, 4 / 3, 2].forEach((z: number, i: number): void =>
      assert.ok(Math.abs(rows[i]! - z) <= 4 * Number.EPSILON, `${i}: ${rows[i]}`),
    );
  });

  test("splits cells at every knot of the stencil support", () => {
    const cells = prepareLocalHermiteField([0, 1, 2], [line(0), line(2, true), line(4)]).interval(0);
    assert.deepEqual(
      cells.map((cell) => [cell.u0, cell.u1]),
      [
        [0, 0.5],
        [0.5, 1],
      ],
    );
  });

  test("blends a ruled cell by thirds between its incident paths", () => {
    const [cell] = prepareLocalHermiteField([0, 1], [line(0), line(3)], "ruled").interval(0);
    assert.deepEqual(
      cell!.grid.map((row) => row[3]),
      [
        [3, 0, 0],
        [3, 0, 1],
        [3, 0, 2],
        [3, 0, 3],
      ],
    );
  });

  test("refuses inadmissible preparations and reads", () => {
    assert.throws(
      () => prepareLocalHermiteField([0, 1], [line(0), line(1)], "cubic" as never),
      /^Error: An explicit supported station interpolation is required$/,
    );
    assert.throws(
      () => prepareLocalHermiteField([1, 1], [line(0), line(1)]),
      /^Error: Increasing physical stations and corresponding paths required$/,
    );
    const field = prepareLocalHermiteField([0, 1], [line(0), line(1)]);
    assert.throws(() => field.interval(1), /^Error: Station interval index outside field$/);
    assert.throws(() => field.station(0, 1.5), /^Error: Station jet outside admitted chart$/);
    assert.throws(() => field.station(0.5, 0), /^Error: Station jet outside admitted chart$/);
  });

  test("joins uneven cells at the derivative of the quadratic through three stations", () => {
    // z = 0, 2, 3 at s = 0, 1, 3 lie on z = 2 s - s (s - 1) / 2, whose derivative is 2.5 - s.
    const field = prepareLocalHermiteField([0, 1, 3], [line(0), line(2), line(3)]);
    for (const [index, start, width] of [[0, 0, 1], [1, 1, 2]] as const)
      for (const { grid } of field.interval(index))
        for (let c: number = 0; c < 4; ++c) {
          const [a, b, d, e] = grid.map((row) => row[c]![2]);
          assert.ok(Math.abs((3 * (b! - a!)) / width - (2.5 - start)) <= 1e-13, `start ${index}, ${c}`);
          assert.ok(Math.abs((3 * (e! - d!)) / width - (2.5 - start - width)) <= 1e-13, `end ${index}, ${c}`);
        }
    [0, 1, 3].forEach((station: number, index: number): void =>
      assert.ok(Math.abs(field.station(index, 0.3).stationPartial[2] - (2.5 - station)) <= 1e-13, `${station}`),
    );
  });

  test("refuses spacings, secants, end derivatives and handles that leave binary64", () => {
    const big: number = Number.MAX_VALUE;
    assert.throws(
      () => prepareLocalHermiteField([-big, big], [line(0), line(1)]),
      /^Error: Increasing spline coordinates required$/,
    );
    const steep = prepareLocalHermiteField([0, 1e-310], [line(0), line(1)]);
    assert.throws(() => steep.interval(0), /^Error: Spline secants must be finite$/);
    assert.throws(() => steep.station(1, 0.5), /^Error: Spline secants must be finite$/);
    // The secants are 0.9 and 0.1 of the limit. The end rule gives 1.5 * 0.9 - 0.5 * 0.1 = 1.3, and
    // the derivative 0.5 of the middle station lifts its handle to 0.9 + 0.5 / 3.
    const large = prepareLocalHermiteField([0, 1, 2], [line(0), line(0.9 * big), line(big)]);
    assert.throws(() => large.station(0, 0), /^Error: Station derivative must be representable$/);
    for (const index of [0, 1])
      assert.throws(() => large.interval(index), /^Error: Station interval controls must be representable$/);
    // The planner omits such an interval and says why.
    assert.deepEqual(
      AutoMovieGeometryCurve.planLocalHermite64({
        name: "steep", topologyDomain: "steep", stations: [0, 1e-310], paths: [line(0), line(1)],
        toleranceMm: 1, maxCellsPerInterval: 32, maxVerticesPerChunk: 64,
      }).plan(0),
      { cells: [], leaves: [], reason: "arithmetic-unprocessed: Spline secants must be finite" },
    );
  });

  test("keeps a path partial over a phase width whose reciprocal overflows", () => {
    // Three controls of the first span are one step apart, so its rate is 3 step / 2^-1030.
    const swift = (z: number, step: number): IAutoMovieCubicBezierCurve64 => ({
      ...line(z),
      phaseIntervals: [2 ** -1030, 1],
      spans: [
        [[0, 0, z], [step, 0, z], [2 * step, 0, z], [3 * step, 0, z]],
        [[3 * step, 0, z], [4, 0, z], [5, 0, z], [6, 0, z]],
      ],
    });
    const field = prepareLocalHermiteField([0, 1], [swift(0, 2 ** -1000), swift(1, 2 ** -1000)]);
    assert.equal(field.station(0, 0).pathPartial[0], 3 * 2 ** 30);
    const refused = prepareLocalHermiteField([0, 1], [swift(0, 1), swift(1, 1)]);
    assert.throws(() => refused.station(0, 0), /^Error: Station path partial must be representable$/);
  });

  test("copies path spans once at preparation without re-reading spans per station or interval query (NM14)", () => {
    let spanReads: number = 0;
    const trackedPaths: IAutoMovieCubicBezierCurve64[] = [0, 2, 4].map((z) => {
      const base = line(z, true);
      return {
        ...base,
        get spans() {
          spanReads += 1;
          return base.spans;
        },
      };
    });
    const field = prepareLocalHermiteField([0, 1, 2], trackedPaths);
    const afterPrepare: number = spanReads;
    for (let i: number = 0; i < 10; ++i) {
      const u: number = i / 9;
      const jet = field.station(1, u);
      assert.ok(Math.abs(jet.position[0] - 3 * u) <= 1e-12);
      assert.ok(Math.abs(jet.stationPartial[2] - 2) <= 1e-12);
    }
    const cells = field.interval(0);
    assert.equal(cells.length, 2);
    assert.equal(
      spanReads - afterPrepare,
      0,
      `expected 0 span property reads after prepare, got ${spanReads - afterPrepare}`,
    );
  });

  test("forms each cut and each path difference once in a sweep over all intervals", () => {
    for (const count of [6, 12]) {
      const stations: number[] = Array.from({ length: count }, (_, i) => i);
      const curves = stations.map((s) => line(s * s, true));
      // A formed piece is the only array that the field stores in a map.
      let formed: number = 0;
      const set = Map.prototype.set;
      const measure = <T>(read: () => T): readonly [T, number] => {
        formed = 0;
        Map.prototype.set = new Proxy(set, {
          apply(target, receiver, args) {
            if (Array.isArray(args[1])) ++formed;
            return Reflect.apply(target, receiver, args);
          },
        });
        try {
          return [read(), formed];
        } finally {
          Map.prototype.set = set;
        }
      };
      const field = prepareLocalHermiteField(stations, curves);
      const sweep = () => stations.slice(1).map((_, i) => field.interval(i));
      const [cells, shared] = measure(sweep);
      // Two halves of every path, and two of every difference of neighbouring paths.
      const bound: number = 2 * count + 2 * (count - 1);
      assert.ok(shared > 0 && shared <= bound, `${shared} of ${bound}`);
      const [again, repeated] = measure(sweep);
      assert.equal(repeated, 0);
      assert.deepEqual(again, cells);
      // A field of its own for each interval forms the pieces of its three or four paths anew.
      const [separate, apart] = measure(() =>
        stations.slice(1).map((_, i) => prepareLocalHermiteField(stations, curves).interval(i)));
      assert.ok(apart > bound, `${apart} of ${bound}`);
      assert.deepEqual(separate, cells);
    }
  });
});
