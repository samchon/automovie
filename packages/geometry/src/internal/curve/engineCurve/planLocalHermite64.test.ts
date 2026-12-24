import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteStream64,
} from "@automovie/interface";

import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { planLocalHermite64 } from "./planLocalHermite64";

function path(y: number, span: (y: number) => AutoMovieCubicBezierControls3): IAutoMovieCubicBezierCurve64 {
  return {
    type: "cubicBezier",
    name: `path-${y}`,
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals: [1],
    spans: [span(y)],
  };
}
const straight = (x: number) => (y: number): AutoMovieCubicBezierControls3 => [
  [x, y, 0],
  [x, y, 1],
  [x, y, 2],
  [x, y, 3],
];
// An S-shaped bulge along the path direction.
const curved = (y: number): AutoMovieCubicBezierControls3 => [
  [0, y, 0],
  [3, y, 1],
  [-3, y, 2],
  [0, y, 3],
];
function input(
  span: (y: number) => AutoMovieCubicBezierControls3,
  policy: Partial<IAutoMovieLocalHermiteStream64.IInput> = {},
): IAutoMovieLocalHermiteStream64.IInput {
  return {
    name: "sheet",
    topologyDomain: "sheet",
    stations: [0, 3],
    paths: [path(0, span), path(3, span)],
    toleranceMm: 0.01,
    maxCellsPerInterval: 1,
    maxVerticesPerChunk: 4,
    stationInterpolation: "ruled",
    ...policy,
  };
}

describe("planLocalHermite64", () => {
  test("keeps an affine cell whole with zero curvature error", () => {
    const planned = planLocalHermite64(input(straight(0))).plan(0);
    assert.equal(planned.reason, undefined);
    assert.equal(planned.leaves.length, 1);
    assert.equal(planned.leaves[0]!.error, 0);
    assert.equal(planned.leaves[0]!.patch, "sheet.interval.0.cell.0");
    assert.deepStrictEqual([planned.leaves[0]!.t0, planned.leaves[0]!.t1], [0, 1]);
  });
  test("plans nothing past the last interval", () => {
    assert.deepStrictEqual(planLocalHermite64(input(straight(0))).plan(1), { cells: [], leaves: [] });
  });
  test("keeps every triangle within the tolerance of the curved sheet, in any direction and size", () => {
    // The controls 0, 3, -3, 0 along z = 3 s give x = 9 s (1 - s) (1 - 2 s).
    const bulge = (s: number): number => 9 * s * (1 - s) * (1 - 2 * s);
    for (const size of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES) {
        const tolerance: number = 0.05 * size;
        const placed = (y: number): AutoMovieCubicBezierControls3 => {
          const [a, b, c, d] = curved(y).map((p) => turn([size * p[0], size * p[1], size * p[2]]));
          return [a!, b!, c!, d!];
        };
        const planned = planLocalHermite64(input(placed, { toleranceMm: tolerance, maxCellsPerInterval: 4096 })).plan(0);
        assert.equal(planned.reason, undefined);
        for (const leaf of planned.leaves) {
          const corner = (row: 0 | 3, column: 0 | 3): AutoMovieVector3Tuple => back(leaf.grid[row]![column]!);
          const [a, b, c, d] = [corner(0, 0), corner(0, 3), corner(3, 3), corner(3, 0)];
          for (const [p, u, t] of [[a, leaf.u0, leaf.t0], [b, leaf.u1, leaf.t0], [c, leaf.u1, leaf.t1], [d, leaf.u0, leaf.t1]] as const) {
            const expected: AutoMovieVector3Tuple = [size * bulge(u), 3 * size * t, 3 * size * u];
            assert.ok(p.every((value, axis) => Math.abs(value - expected[axis]!) <= 1e-12 * size), `${p} at ${u}, ${t}`);
          }
          for (const triangle of [[a, b, c], [a, c, d]])
            for (const [x, , z] of sampleSimplex(triangle))
              assert.ok(Math.abs(x - size * bulge(z / (3 * size))) <= tolerance + 1e-12 * size, `${x} at ${z}`);
        }
      }
  });
  test("subdivides a curved cell into leaves that tile it", () => {
    const planned = planLocalHermite64(input(curved, { toleranceMm: 0.5, maxCellsPerInterval: 4096 })).plan(0);
    assert.equal(planned.reason, undefined);
    const area = (u0: number, u1: number, t0: number, t1: number): number => (u1 - u0) * (t1 - t0);
    assert.equal(
      planned.leaves.reduce((sum, l) => sum + area(l.u0, l.u1, l.t0, l.t1), 0),
      planned.cells.reduce((sum, c) => sum + area(c.u0, c.u1, 0, 1), 0),
    );
  });
  test("reports an exhausted cell budget instead of partial leaves", () => {
    assert.deepStrictEqual(planLocalHermite64(input(curved)).plan(0), {
      cells: [],
      leaves: [],
      reason: "resource-unprocessed: maxCellsPerInterval",
    });
  });
  test("reports overflowing derivative bounds as unprocessed arithmetic", () => {
    const planned = planLocalHermite64(input(straight(2 ** 1023))).plan(0);
    assert.equal(planned.reason, "arithmetic-unprocessed: overflowed tensor derivative estimate");
    assert.equal(planned.leaves.length, 0);
  });
  test("refuses unnamed domains and nonpositive budgets", () => {
    for (const policy of [
      { name: " " },
      { topologyDomain: "" },
      { toleranceMm: 0 },
      { maxCellsPerInterval: 0 },
      { maxVerticesPerChunk: 2 },
      { vertexOffset: -1 },
    ])
      assert.throws(
        () => planLocalHermite64(input(straight(0), policy)),
        /positive tolerance and resource budgets/,
      );
  });
});
