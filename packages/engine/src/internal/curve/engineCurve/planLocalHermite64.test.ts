import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteStream64,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
  test("subdivides a curved cell into in-tolerance leaves that tile it", () => {
    const planned = planLocalHermite64(input(curved, { toleranceMm: 0.5, maxCellsPerInterval: 4096 })).plan(0);
    assert.equal(planned.reason, undefined);
    assert.ok(planned.leaves.length > 1);
    assert.equal(planned.leaves.every((leaf) => leaf.error <= 0.5), true);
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
