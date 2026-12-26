import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftMesh } from "../loft-solid/ILoftMesh";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { contourLoftComposition } from "../loft-solid/contourLoftComposition";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftComposition } from "../loft-solid/readLoftComposition";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftNet } from "./ILoftNet";
import { carryLoftNet } from "./carryLoftNet";
import { crossLoftCharts } from "./crossLoftCharts";
import { placeOnLoft } from "./placeOnLoft";
import { prepareLoftChart } from "./prepareLoftChart";
import { prepareLoftNet } from "./prepareLoftNet";

/** Searches that go down a hierarchy of triangles. */
const SEARCHES: { count: number } = vi.hoisted(() => ({ count: 0 }));
vi.mock(import("../loft-solid/searchLoftSubtree"), async (load) => {
  const { searchLoftSubtree } = await load();
  return {
    searchLoftSubtree: (...args: Parameters<typeof searchLoftSubtree>): number => {
      ++SEARCHES.count;
      return searchLoftSubtree(...args);
    },
  };
});

const { cos, sin } = AutoMovieGeometryMath;
const DETAIL: number = 0.8;
const JOIN: number = 1;

/** A ball of radius 10 at the origin. */
const BALL: ILoftSolid = prepareLoftSolid({
  detail: DETAIL, start: [0, -10, 0], end: [0, 10, 0],
  rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = 10 * sin(Math.PI * i / 8);
    return [wide * cos(Math.PI * j / 8), -10 * cos(Math.PI * i / 8), wide * sin(Math.PI * j / 8)];
  })),
});

/** A round tube along the x axis from within the ball to 24, beside the axis by a height. */
const tube = (radius: number, height: number): ILoftSolid => prepareLoftSolid({
  detail: DETAIL, start: [4 - radius, height, 0], end: [24, height, 0],
  rows: Array.from({ length: 11 }, (_, i) => Array.from({ length: 12 }, (__, j): AutoMovieVector3Tuple =>
    [4 + 1.6 * i, height + radius * cos(Math.PI * j / 6), radius * sin(Math.PI * j / 6)])),
});

const join = (limb: ILoftSolid): ILoftComposition => ({
  type: "union", radius: JOIN,
  children: [limb, BALL].map((solid, i) => ({ type: "part", name: `${i}`, solid, frame: null, root: 0 })),
});

/** Smallest angle of a triangle in degrees, and faces that lie against their normals. */
function judge(positions: ArrayLike<number>, normals: ArrayLike<number>, indices: ArrayLike<number>): { sharpest: number; turned: number } {
  let [greatest, turned]: [number, number] = [-1, 0];
  for (let f: number = 0; f < indices.length; f += 3) {
    const [a, b, c] = [0, 1, 2].map((i) => [0, 1, 2].map((axis) => positions[3 * indices[f + i]! + axis]!)) as [number[], number[], number[]];
    const minus = (p: number[], q: number[]): number[] => p.map((v, i) => v - q[i]!);
    const inner = (p: number[], q: number[]): number => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]] as const) {
      const [u, v] = [minus(q, p), minus(r, p)];
      greatest = Math.max(greatest, inner(u, v) / Math.sqrt(inner(u, u) * inner(v, v)));
    }
    const [u, v] = [minus(b, a), minus(c, a)] as [number[], number[]];
    const face: number[] = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    if ([0, 1, 2].every((i) => inner(face, [0, 1, 2].map((axis) => normals[3 * indices[f + i]! + axis]!)) < 0)) ++turned;
  }
  return { sharpest: AutoMovieGeometryMath.acos(greatest) * 180 / Math.PI, turned };
}

/** Farthest that a vertex lies from the joined skin. */
const miss = (tree: ILoftComposition, positions: ArrayLike<number>): number => {
  let most: number = 0;
  for (let i: number = 0; i < positions.length; i += 3)
    most = Math.max(most, Math.abs(readLoftComposition(tree, positions[i]!, positions[i + 1]!, positions[i + 2]!)!.distance));
  return most;
};

/** The net of a tube of radius 3 at the middle of the ball. */
function cut(): { mesh: ILoftMesh; net: ILoftNet; ball: ILoftChart } {
  const limb: ILoftSolid = tube(3, 0);
  const mesh: ILoftMesh = contourLoftComposition(join(limb));
  const ball: ILoftChart = prepareLoftChart(BALL);
  const net: ILoftNet | null = prepareLoftNet({
    mesh, driving: prepareLoftChart(limb), other: ball, rest: 9, turns: 48, reach: 2 * JOIN,
    enters: { station: 3, other: { station: 3, turn: 0 } },
  });
  assert.ok(net);
  return { mesh, net, ball };
}

test("a tube enters a ball on the circle at which their radii meet, and every place keeps its turn", () => {
  const before: ILoftNet.ICrossing[] = Array.from({ length: 12 }, (_, k) =>
    ({ turn: k / 12, station: 3, other: { station: 3, turn: 0 } }));
  const limb: ILoftChart = prepareLoftChart(tube(3, 0));
  const curve = crossLoftCharts({ driving: limb, other: prepareLoftChart(BALL), before, rest: 9 });
  assert.ok(curve);
  for (const [k, { station, turn }] of curve.entries()) {
    assert.equal(turn, k / 12);
    // A cubic through twelve points leaves the circle by 0.1 % of its radius.
    const [x, y, z] = placeOnLoft(limb, station, turn).at;
    assert.ok(Math.abs(x - Math.sqrt(100 - 9)) < 0.02, `${x}`);
    assert.ok(Math.abs(Math.sqrt(y * y + z * z) - 3) < 0.01);
  }
});

test("a net cut once follows a crossing that moves by half a radius on a thicker tube", () => {
  const { mesh, net, ball } = cut();
  const reference = judge(mesh.positions, mesh.normals, mesh.indices);
  const thick: ILoftSolid = tube(1.4 * 3, 1.5);
  const chart: ILoftChart = prepareLoftChart(thick);
  SEARCHES.count = 0;
  const carried = carryLoftNet({ net, driving: chart, other: ball, radius: JOIN });
  assert.equal(SEARCHES.count, 0);
  assert.ok(carried);
  const contoured: ILoftMesh = contourLoftComposition(join(thick));
  const now = judge(carried.positions, carried.normals, net.indices);
  assert.equal(now.turned, 0);
  assert.ok(now.sharpest >= reference.sharpest / 2, `${now.sharpest} instead of ${reference.sharpest} degrees`);
  assert.ok(miss(join(thick), carried.positions) <= miss(join(thick), contoured.positions));
});

test("a net gives no answer where the tube no longer enters the ball", () => {
  const { net, ball } = cut();
  assert.equal(carryLoftNet({ net, driving: prepareLoftChart(tube(3, 12)), other: ball, radius: JOIN }), null);
});
