import type { IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { finishGarments } from "./finishGarments";

const THICKNESS: number = 0.001;
const TOLERANCE: number = 1e-5;

/** A rectangle of cells whose outline is one opening on each side, and its places on a surface. */
function sheet(cells: number, place: (x: number, y: number) => [number, number, number], plies: number = 1): {
  topology: IAutoMovieGarmentTopology;
  points: number[];
} {
  const row: number = cells + 1;
  const flat: { x: number; y: number }[] = [];
  const points: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j < row; ++j)
    for (let i: number = 0; i < row; ++i) {
      const [x, y]: [number, number] = [i / cells, j / cells];
      flat.push({ x, y });
      points.push(...place(x, y));
      if (i < cells && j < cells) {
        const a: number = j * row + i;
        indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
    }
  const side = (from: number, step: number): number[] => Array.from({ length: cells }, (_, i) => from + i * step);
  const particles: number[] = [
    ...side(0, 1), ...side(cells, row), ...side(row * row - 1, -1), ...side(row * cells, -row)];
  return { points, topology: {
    flat, panels: flat.map(() => "piece"), particles: flat.map((_, i) => i), indices,
    masses: flat.map(() => 1), seams: [],
    rims: [{ particles, names: particles.map((_, i) => i < cells ? "hem" : "side") }],
    corners: [0, cells, row * row - 1, row * cells],
    plies: flat.map(({ y }) => y === 0 ? plies : 1),
  } };
}
/** The drawing of one cloth by itself. */
function finish(topology: IAutoMovieGarmentTopology, levels: number, tolerance: number): {
  indices: number[];
  uvs: number[];
  place: (points: readonly number[]) => Float64Array;
} {
  const { surfaces, place } = finishGarments([{ topology, thickness: THICKNESS }], levels, tolerance);
  return { ...surfaces[0]!, place: (points) => place([points])[0]! };
}
const vertices = (positions: Float64Array): [number, number, number][] =>
  Array.from({ length: positions.length / 3 }, (_, i) => [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!]);

describe("finishGarments", () => {
  it("draws no point of a cylinder farther from it than its curve allows, and none of the solved ones elsewhere", () => {
    const radius: number = 0.1;
    // A quarter turn of a sleeve.
    const place = (x: number, y: number): [number, number, number] =>
      [radius * Math.sin(x * Math.PI / 2), y * 0.1, radius * Math.cos(x * Math.PI / 2)];
    const error = (levels: number): number => {
      const { topology, points } = sheet(6, place);
      const { indices, place: draw } = finish(topology, levels, TOLERANCE);
      const positions: Float64Array = draw(points);
      for (let i: number = 0; i < points.length; ++i) assert.equal(positions[i], points[i]);
      let most: number = 0;
      // Middles of the lines between the edges, which have only their own line to follow.
      for (let i: number = 0; i < indices.length; ++i) {
        const [a, b]: [number, number] = [3 * indices[i]!, 3 * indices[i % 3 === 2 ? i - 2 : i + 1]!];
        const [x, y, z]: number[] = [0, 1, 2].map((k) => (positions[a + k]! + positions[b + k]!) / 2);
        if (y! < 0.02 || y! > 0.08 || x! < 0.03 || z! < 0.03) continue;
        most = Math.max(most, Math.abs(Math.hypot(x!, z!) - radius));
      }
      return most;
    };
    const [plain, once, twice] = [error(0), error(1), error(2)];
    // Half as long chords leave a quarter of the sagitta.
    assert.ok(once < plain / 3 && twice < once / 3, `${plain} ${once} ${twice}`);
  });

  it("keeps a flat cloth flat within its corners, and as large as it was cut", () => {
    const { topology, points } = sheet(3, (x, y) => [x, y, 0]);
    const { indices, uvs, place } = finish(topology, 2, TOLERANCE);
    const positions: Float64Array = place(points);
    let area: number = 0;
    for (let i: number = 0; i < indices.length; i += 3) {
      const [a, b, c]: number[] = indices.slice(i, i + 3);
      if ([a, b, c].some((v) => Math.abs(positions[3 * v! + 2]!) > 1e-12)) continue;
      area += ((positions[3 * b!]! - positions[3 * a!]!) * (positions[3 * c! + 1]! - positions[3 * a! + 1]!) -
        (positions[3 * b! + 1]! - positions[3 * a! + 1]!) * (positions[3 * c!]! - positions[3 * a!]!)) / 2;
    }
    assert.ok(Math.abs(area - 1) < 1e-9, `${area}`);
    assert.equal(uvs.length / 2, positions.length / 3);
    for (const [i, [x, y, z]] of vertices(positions).entries())
      if (z === 0) assert.ok(Math.hypot(x - uvs[2 * i]!, y - uvs[2 * i + 1]!) < 1e-9);
  });

  it("makes an edge as thick to the inner side as its plies, and closed but for its last line", () => {
    for (const plies of [1, 3]) {
      const { topology, points } = sheet(3, (x, y) => [x, y, 0], plies);
      const { indices, place } = finish(topology, 1, TOLERANCE);
      const positions: Float64Array = place(points);
      const depth = (y: number): number => vertices(positions)
        .filter((one) => Math.abs(one[0] - 0.5) < 0.1 && Math.abs(one[1] - y) < 0.01)
        .reduce((most, one) => Math.max(most, -one[2]), 0);
      assert.ok(Math.abs(depth(0) - (plies - 1 / 2) * THICKNESS) < 1e-12);
      assert.ok(Math.abs(depth(1) - THICKNESS / 2) < 1e-12);
      // The outer side is the one that the faces turn to, and no lip rises above it.
      assert.ok(vertices(positions).every(([, , z]) => z < 1e-12));
      // Every line of the drawing is walked once each way, except along the end of the lip.
      const walked: Set<string> = new Set();
      for (let i: number = 0; i < indices.length; ++i) {
        const line: string = `${indices[i]}:${indices[i % 3 === 2 ? i - 2 : i + 1]}`;
        assert.ok(!walked.has(line));
        walked.add(line);
      }
      const loose: number = [...walked].filter((line) => !walked.has(line.split(":").reverse().join(":"))).length;
      assert.equal(loose, 4 * 3 * 2);
    }
  });

  it("misses the round of an edge by less than the tolerance", () => {
    const { topology, points } = sheet(2, (x, y) => [x, y, 0], 3);
    const radius: number = 2.5 * THICKNESS / 2;
    for (const tolerance of [1e-4, 1e-5]) {
      const { indices, place } = finish(topology, 0, tolerance);
      const all: [number, number, number][] = vertices(place(points));
      let most: number = 0;
      for (let i: number = 0; i < indices.length; ++i) {
        const [a, b] = [all[indices[i]!]!, all[indices[i % 3 === 2 ? i - 2 : i + 1]!]!];
        // Around the middle of the hem, whose round lies about (y, z) = (0, -radius).
        if (a[0] !== 0.5 || b[0] !== 0.5 || a[1] > 1e-9 || b[1] > 1e-9) continue;
        most = Math.max(most, radius - Math.hypot((a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + radius));
      }
      assert.ok(most > 0 && most <= tolerance * (1 + 1e-9), `${most}`);
    }
  });

  it("shades two sewn pieces as one surface", () => {
    // Two squares that meet at a right angle. Each has its own copy of the shared line.
    const topology: IAutoMovieGarmentTopology = {
      flat: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => ({ x: x!, y: y! })),
      panels: [..."llllrrrr"], particles: [0, 1, 2, 3, 1, 4, 5, 2], masses: new Array<number>(6).fill(1),
      indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], seams: [{ id: "side", a: [1, 2], b: [4, 7], notches: [] }], rims: [],
    };
    const { surfaces, place, shade } = finishGarments([{ topology, thickness: THICKNESS }], 1, TOLERANCE);
    const placed: Float64Array[] = place([[0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, -1, 1, 1, -1]]);
    const [normals] = shade(placed);
    assert.equal(normals!.length, placed[0]!.length);
    assert.equal(surfaces[0]!.uvs.length / 2, normals!.length / 3);
    const at = (vertex: number): number[] => normals!.slice(3 * vertex, 3 * vertex + 3);
    for (const [one, other] of [[1, 4], [2, 7]] as const) assert.deepEqual(at(one), at(other));
    // The shared normal is the sum of the doubled areas of every face at either copy.
    for (const pair of [[1, 4], [2, 7]]) {
      const sum: [number, number, number] = [0, 0, 0];
      const { indices } = surfaces[0]!;
      for (let i: number = 0; i < indices.length; i += 3) {
        const corners: number[] = indices.slice(i, i + 3);
        const shared: number = corners.filter((v) => pair.includes(v)).length;
        const [a, b, c] = corners.map((v) => placed[0]!.slice(3 * v, 3 * v + 3)) as [Float64Array, Float64Array, Float64Array];
        const [u, w] = [b, c].map((p) => p.map((value, k) => value - a[k]!)) as [Float64Array, Float64Array];
        for (let k: number = 0; k < 3; ++k)
          sum[k]! += shared * (u[(k + 1) % 3]! * w[(k + 2) % 3]! - u[(k + 2) % 3]! * w[(k + 1) % 3]!);
      }
      const size: number = Math.hypot(...sum);
      for (let k: number = 0; k < 3; ++k) assert.ok(Math.abs(at(pair[0]!)[k]! - sum[k]! / size) < 1e-12, `${pair}`);
      // One square turns to +Z and the other to +X, so it leans to both.
      assert.ok(at(pair[0]!)[0]! > 0 && at(pair[0]!)[2]! > 0, `${at(pair[0]!)}`);
    }
    for (let v: number = 0; v < 8; ++v) assert.ok(Math.abs(Math.hypot(...at(v)) - 1) < 1e-12);
  });

  it("keeps two cloths on their sides where their curves would cross", () => {
    const gap: number = 0.0015;
    // The lower cloth runs level and then falls, so its curve rises over the level part.
    const lower = sheet(6, (x, y) => [x, y, x < 0.6 ? 0 : -0.05]);
    const upper = sheet(6, (x, y) => [x, y, gap]);
    const heights = (positions: Float64Array): number[] => vertices(positions).map(([, , z]) => z);
    const alone: number[] = heights(finish(lower.topology, 1, TOLERANCE).place(lower.points));
    assert.ok(Math.max(...alone) > gap);
    const { place } = finishGarments(
      [upper, lower].map(({ topology }) => ({ topology, thickness: THICKNESS })), 1, TOLERANCE);
    const [above, below]: Float64Array[] = place([upper.points, lower.points]);
    // Both sheets divide alike, so equal vertices lie over each other. The lips follow them.
    const drawn: number = 13 * 13;
    const [high, low]: number[][] = [heights(above!), heights(below!)];
    for (let i: number = 0; i < drawn; ++i) assert.ok(high[i]! - low[i]! >= THICKNESS - TOLERANCE, `${i}: ${high[i]! - low[i]!}`);
    for (const [positions, { points }] of [[above!, upper], [below!, lower]] as const)
      for (let i: number = 0; i < points.length; ++i) assert.equal(positions[i], points[i]);
  });
});
