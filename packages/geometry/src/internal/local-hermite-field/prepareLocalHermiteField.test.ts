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
});
