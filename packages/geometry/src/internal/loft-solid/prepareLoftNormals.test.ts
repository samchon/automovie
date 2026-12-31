import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftCurves } from "./prepareLoftCurves";
import { prepareLoftNormals } from "./prepareLoftNormals";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftChart } from "./readLoftChart";
import { sampleLoftCharts } from "./sampleLoftCharts";

const { cos, hypot, sin } = AutoMovieGeometryMath;

type IPlaceOnLoft = Pick<ILoftSolidReading, "vertices" | "shares">;

/** An uneven tube, so the curves over its tips run into sketches that are divided at other places. */
const tube = (side: 1 | -1, more: Partial<ILoftSolidSketch> = {}): ILoftSolidSketch => ({
  detail: 2, start: [0.5, -2, 0], end: [1, 14, 0],
  rows: [3, 4, 3.5, 5, 4].map((wide, i) => Array.from({ length: 7 }, (_, j): AutoMovieVector3Tuple => {
    const turn: number = 2 * Math.PI * j / 7 + 0.2 * sin(j + i);
    return [wide * cos(turn) + 0.3 * i, 3 * i + 0.4 * cos(turn), side * 0.7 * wide * sin(turn)];
  })),
  ...more,
});

/** Loops round an axis, which all touch it in one point. */
const spindle: ILoftSolidSketch = {
  detail: 2, corners: [0],
  rows: Array.from({ length: 6 }, (_, i) => ([[0, 0], [2, -1.5], [4, 0], [2, 1.5]] as const).map(
    ([far, y]): AutoMovieVector3Tuple => [far * cos(Math.PI * i / 3), y, far * sin(Math.PI * i / 3)])),
};

const cross = (a: readonly number[], b: readonly number[]): number[] =>
  [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];

const unit = (v: readonly number[]): number[] => v.map((x) => x / hypot(v[0]!, v[1]!, v[2]!));

const apart = (a: readonly number[], b: readonly number[]): number =>
  hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

/** Mean of the normals at the corners of a triangle by the shares of a place. */
const mixed = ({ normals }: ILoftSolid, { vertices, shares }: IPlaceOnLoft): number[] =>
  unit([0, 1, 2].map((a) => vertices.reduce((sum, v, k) => sum + shares[k]! * normals[3 * v + a]!, 0)));

/** Normal of the loft by difference quotients of its places, on the side that is given. */
function quotient(sketch: ILoftSolidSketch, [station, turn]: readonly [number, number], side: readonly number[]): number[] {
  // Such a step leaves about its square times the third derivative, and the rounding of a place over the step.
  const step: number = 1e-5;
  const n: number = sketch.rows.length;
  const chart = (s: number, t: number): number[] =>
    [sketch.start ? s : s - n * Math.floor(s / n), t - Math.floor(t)];
  const at: Float64Array = sampleLoftCharts(sketch, Float64Array.from([
    ...chart(station + step, turn), ...chart(station - step, turn),
    ...chart(station, turn + step), ...chart(station, turn - step),
  ]));
  const slope = (k: number): number[] => [0, 1, 2].map((a) => (at[3 * k + a]! - at[3 * k + 3 + a]!) / (2 * step));
  const normal: number[] = unit(cross(slope(0), slope(2)));
  return normal[0]! * side[0]! + normal[1]! * side[1]! + normal[2]! * side[2]! < 0 ? normal.map((x) => -x) : normal;
}

const listTriangles = ({ triangles }: ILoftSolid): [number, number, number][] =>
  Array.from({ length: triangles.length / 3 }, (_, k) => [triangles[3 * k]!, triangles[3 * k + 1]!, triangles[3 * k + 2]!]);

test("a place inside any triangle has the normal of the cubic loft, which the mean of its corners misses", () => {
  const reversed: Set<boolean> = new Set();
  for (const sketch of [
    tube(1), tube(-1), tube(1, { corners: [0, 3], turns: [{ row: 2, points: [0, 1] }] }), spindle,
  ]) {
    const solid: ILoftSolid = prepareLoftSolid(sketch);
    const read = prepareLoftNormals(prepareLoftCurves(sketch), solid);
    reversed.add(solid.reversed!);
    let missed: number = 0;
    for (const vertices of listTriangles(solid)) {
      const place: IPlaceOnLoft = { vertices, shares: [0.5, 0.3, 0.2] };
      const mean: number[] = mixed(solid, place);
      const wanted: number[] = quotient(sketch, readLoftChart(solid.charts, solid.period, place), mean);
      const normal = read(place);
      assert.ok(normal);
      assert.ok(apart(normal, wanted) < 1e-6, `${normal} beside ${wanted}`);
      missed = Math.max(missed, apart(mean, wanted));
    }
    assert.ok(missed > 1e-3, `the mean misses ${missed}`);
  }
  assert.equal(reversed.size, 2);
});

test("a tip and a point that all sketches share have no normal of their own", () => {
  for (const [sketch, shared] of [[tube(1), tube(1).start!], [tube(1), tube(1).end!], [spindle, [0, 0, 0]]] as const) {
    const solid: ILoftSolid = prepareLoftSolid(sketch);
    const read = prepareLoftNormals(prepareLoftCurves(sketch), solid);
    let seen: number = 0;
    for (const vertices of listTriangles(solid)) vertices.forEach((v, k) => {
      if (apart([...solid.positions.subarray(3 * v, 3 * v + 3)], shared) > 1e-12) return;
      ++seen;
      assert.equal(read({ vertices, shares: [k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0] }), null);
    });
    assert.ok(seen > 0);
  }
});

test("the bends of a column are solved at its first reading only", () => {
  const sketch: ILoftSolidSketch = tube(1);
  const curves = prepareLoftCurves(sketch);
  const solid: ILoftSolid = prepareLoftSolid(sketch, false, false, curves);
  let solves: number = 0;
  const read = prepareLoftNormals({
    ...curves,
    lines: curves.lines.map((line): typeof line => ({
      turns: line.turns,
      cubic: {
        starts: [], ends: [],
        weigh: (places, derivatives) => line.cubic.weigh(places, derivatives),
        solve: (values, stride) => {
          ++solves;
          return line.cubic.solve!(values, stride);
        },
      },
    })),
  }, solid);
  assert.equal(solves, 0);
  const whole: number = curves.phases.at(-1)!;
  /** Places in the middle of all triangles between two points of the sketches. */
  const listPlaces = (point: number): IPlaceOnLoft[] => listTriangles(solid)
    .map((vertices): IPlaceOnLoft => ({ vertices, shares: [1 / 3, 1 / 3, 1 / 3] }))
    .filter((place) => {
      const [, turn]: [number, number] = readLoftChart(solid.charts, solid.period, place);
      const phase: number = (turn - Math.floor(turn)) * whole;
      return phase > curves.phases[point]! && phase < curves.phases[point + 1]!;
    });
  const [one, other]: IPlaceOnLoft[][] = [listPlaces(1), listPlaces(4)];
  assert.ok(one!.length > 4 && other!.length > 4);
  // The first column also solves how the sketches opposite the tips pull on it.
  read(one![0]!);
  assert.equal(solves, 2);
  for (const place of one!) read(place);
  assert.equal(solves, 2);
  for (const place of [...other!, ...one!]) read(place);
  assert.equal(solves, 3);
});
