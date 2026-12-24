import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IWallRun } from "./IWallRun";
import { wallEnds } from "./wallEnds";
import { wallReach } from "./wallReach";

type Point = readonly [number, number];

function wall(a: Point, b: Point, thickness: number = 0.2, lean: number = 0): IWallRun {
  const point = ([x, z]: Point): IAutoMovieEnvironmentPlanPoint => ({ x, z });
  const length: number = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return {
    a: point(a), b: point(b), from: "hall", to: null, length, thickness, lean, finish: { color: "#ffffff" },
    outline: [{ x: 0, y: 0 }, { x: length, y: 0 }, { x: length, y: 3 }, { x: 0, y: 3 }],
    ends: [{ y: 0, z: 0 }, { y: 0, z: 0 }],
  };
}

function cut(walls: readonly IWallRun[]): string[] {
  const told: string[] = [];
  wallEnds(walls, (_, reason) => told.push(reason));
  return told;
}

/** The distance of a point of one wall from the middle of another, toward the other's `+Z`. */
function across(run: IWallRun, x: number, y: number, z: number, other: IWallRun): number {
  const place = ({ a, b, length, lean }: IWallRun) => {
    const angle: number = lean * Math.PI / 180;
    const u = { x: (b.x - a.x) / length, z: (b.z - a.z) / length };
    return { a, u, sine: Math.sin(angle), cosine: Math.cos(angle) };
  };
  const own = place(run);
  const out: number = y * own.sine + z * own.cosine;
  const p = { x: own.a.x + own.u.x * x - own.u.z * out, y: y * own.cosine - z * own.sine, z: own.a.z + own.u.z * x + own.u.x * out };
  const to = place(other);
  return ((p.x - to.a.x) * -to.u.z + (p.z - to.a.z) * to.u.x) * to.cosine - p.y * to.sine;
}

describe("The ends of walls that meet", () => {
  it("lie in the mitre of a right corner", () => {
    const [first, second] = [wall([0, 0], [4, 0]), wall([4, 0], [4, 3])];
    assert.deepEqual(cut([first, second]), []);
    assert.deepEqual(wallReach(first, 1, 0.1), [0, 3.9]);
    assert.deepEqual(wallReach(first, 1, -0.1), [0, 4.1]);
    assert.deepEqual(wallReach(second, 2, 0.1), [0.1, 3]);
  });

  it("lie where faces meet, for unlike leans and thicknesses, any angle and either order of the ends", () => {
    for (const turned of [false, true]) {
      const [p, q]: [Point, Point] = [[4, 0], [5, 3]];
      const first = wall([0, 0], p, 0.3, 12);
      const second = turned ? wall(q, p, 0.1, 5) : wall(p, q, 0.1, -5);
      assert.deepEqual(cut([first, second]), []);
      for (const y of [0, 2]) for (const side of [-0.5, 0.5]) {
        const end: number = wallReach(first, y, side * 0.3)[1];
        const met: number = across(first, end, y, side * 0.3, second);
        assert.ok(nclose(met, (turned ? -side : side) * 0.1, 1e-9), `${turned} ${y} ${side}: ${met}`);
      }
    }
  });

  it("stay square in one line, where a third wall runs into the two that go on", () => {
    const [one, other, third] = [wall([0, 0], [2, 0]), wall([2, 0], [5, 0]), wall([2, 0], [2, 3])];
    assert.deepEqual(cut([one, other, third]), []);
    for (const run of [one, other, third]) assert.deepEqual(wallReach(run, 1, 0.1), [0, run.length]);
    assert.equal(cut([wall([0, 0], [2, 0]), wall([2, 0], [5, 0], 0.2, 5)]).length, 1);
  });

  it("stay square on a wall that is shorter than its corners, and both neighbours keep theirs elsewhere", () => {
    const row = [wall([0, 0], [4, 0]), wall([4, 0], [4, 0.1]), wall([4, 0.1], [0, 0.1])];
    assert.equal(cut(row).length, 1);
    for (const run of row) assert.deepEqual(wallReach(run, 1, 0.1), [0, run.length]);
  });
});
