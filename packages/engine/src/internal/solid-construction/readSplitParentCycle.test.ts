import type { IAutoMovieSolidCycle, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IConstructionSplitBoundary } from "./IConstructionSplitBoundary";
import { readSplitParentCycle } from "./readSplitParentCycle";

describe("readSplitParentCycle", () => {
  const turn: number = 2 * Math.PI;
  const surface: IAutoMovieSolidSurface = {
    name: "host",
    orientation: 1,
    jet: (): IAutoMovieSolidSurface.IJet => ({ p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] }),
  };
  // The cut stands at station 10 + phase and keeps the stations below it.
  const cut: IConstructionSplitBoundary = { surface, normal: [1, 0, 0], out: 1, at: (phase: number): number => 10 + phase };
  // Four quarter arcs at station 10, each neighbouring a child phase range 10 wide.
  const cycle: IAutoMovieSolidCycle.ICycle = {
    kind: "end",
    vertices: [0, 1, 2, 3],
    chart: [0, 1, 2, 3].map((k: number): [number, number] => [10, (turn * k) / 4]),
    neighbours: [0, 1, 2, 3].map((k: number): IAutoMovieSolidCycle.INeighbour => ({ face: 2, from: [0, 10 * k], to: [0, 10 * (k + 1)] })),
  };
  const read: IAutoMovieSolidCycle.ICycle = readSplitParentCycle(cycle, cut);

  test("keeps the cycle and reads the cut as its boundary curve", () => {
    assert.equal(read.vertices, cycle.vertices);
    assert.equal(read.along, cut.at);
    assert.equal(read.exact?.count, 4);
  });

  test("keeps the stations on the cut's inner side, the cut included", () => {
    assert.equal(read.exact?.kept?.(10, 0), true);
    assert.equal(read.exact?.kept?.(9, 0), true);
    assert.equal(read.exact?.kept?.(11, 0), false);
  });

  test("locates a phase's arc and its share, with the distance to the cut", () => {
    const foot = read.exact!.foot!(10, turn / 8);
    assert.equal(foot.segment, 0);
    assert.ok(Math.abs(foot.share - 0.5) < 1e-15);
    assert.ok(Math.abs(foot.distance - turn / 8) < 1e-15);
  });

  test("reads the closing arc up to a full turn, and phases a turn away", () => {
    const closing = read.exact!.foot!(10, (7 * turn) / 8);
    assert.equal(closing.segment, 3);
    assert.ok(Math.abs(closing.share - 0.5) < 1e-15);
    const wrapped = read.exact!.foot!(10, turn / 8 + turn);
    assert.equal(wrapped.segment, 0);
    assert.ok(Math.abs(wrapped.share - 0.5) < 1e-12);
  });

  test("crosses to the neighbour's phase at the foot's share", () => {
    const across: [number, number] = read.exact!.across(10, turn / 8);
    assert.equal(across[0], 0);
    assert.ok(Math.abs(across[1] - 5) < 1e-14);
    assert.ok(Math.abs(read.exact!.across(10, (5 * turn) / 8)[1] - 25) < 1e-13);
  });
});
