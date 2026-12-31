import type { IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryGarment } from "../../model/AutoMovieGeometryGarment";
import { finishGarments } from "./finishGarments";
import { prepareGarmentLips } from "./prepareGarmentLips";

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
  it("keeps the two panel charts separate around a sewn hem while sharing its shape and shading", () => {
    const topology: IAutoMovieGarmentTopology = {
      flat: [[0, 0], [1, 0], [0, 1], [7, 1], [8, 0], [8, 1]].map(([x, y]) => ({ x: x!, y: y! })),
      panels: ["a", "a", "a", "b", "b", "b"],
      particles: [0, 1, 2, 2, 1, 3], masses: [1, 2, 2, 1],
      indices: [0, 1, 2, 3, 4, 5],
      seams: [{ id: "diagonal", a: [1, 2], b: [4, 3], notches: [] }],
      rims: [{ particles: [0, 1, 3, 2], names: ["hem", "hem", "hem", "hem"] }],
      corners: [0, 1, 2, 3],
    };
    for (const levels of [0, 1, 2]) {
      const finish = AutoMovieGeometryGarment.prepareFinish(
        [{ topology, thickness: THICKNESS }], { levels, tolerance: TOLERANCE },
      );
      const { indices, uvs } = finish.surfaces[0]!;
      const placed = finish.place([[0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0.2]]);
      const positions = placed[0]!;
      const normals = finish.shade(placed)[0]!;
      for (let i = 0; i < indices.length; i += 3) {
        const chart = indices.slice(i, i + 3).map((vertex) => uvs[2 * vertex]!);
        assert.ok(chart.every((u) => u < 2) || chart.every((u) => u > 6), `mixed charts ${chart}`);
        const [a, b, c] = indices.slice(i, i + 3).map((v) => 2 * v) as [number, number, number];
        const area = (uvs[b]! - uvs[a]!) * (uvs[c + 1]! - uvs[a + 1]!) -
          (uvs[b + 1]! - uvs[a + 1]!) * (uvs[c]! - uvs[a]!);
        assert.ok(area > 0, `collapsed or reversed chart at face ${i / 3}`);
      }
      const copies = new Map<string, number>();
      let shared = 0;
      for (const [v, point] of vertices(positions).entries()) {
        const key = point.join(",");
        const other = copies.get(key);
        if (other === undefined) copies.set(key, v);
        else if (Math.abs(uvs[2 * other]! - uvs[2 * v]!) > 4) {
          assert.deepEqual(normals.slice(3 * v, 3 * v + 3), normals.slice(3 * other, 3 * other + 3));
          if (point[2] < 0) ++shared;
        }
      }
      assert.ok(shared >= 2);
    }
  });

  it("follows the finished triangle, its opening and its closure stops through subdivision", () => {
    const { topology: plain, points } = sheet(3, (x, y) => [x, y, x * x]);
    const topology: IAutoMovieGarmentTopology = {
      ...plain,
      sites: [
        {
          id: "clip", type: "face", normal: "y", side: "outer",
          particles: [0, 1, 4], weights: [0.4, 0.3, 0.3], along: [0, 3],
          stops: [{ closure: "closed", particles: [1, 5, 4], weights: [0.2, 0.7, 0.1], along: [3, 0] }],
        },
        { type: "mouth", id: "opening", particles: plain.rims[0]!.particles },
      ],
    };
    for (const levels of [0, 1, 2]) {
      const finish = AutoMovieGeometryGarment.prepareFinish(
        [{ topology, thickness: THICKNESS }], { levels, tolerance: TOLERANCE },
      );
      const surface = finish.surfaces[0]!;
      const { particles, sites, uvs, indices } = surface;
      assert.ok(sites && particles);
      const placed = finish.place([points])[0]!;
      const rows = new Map(particles.map((p, i) => [p, i]));
      const mouth = sites[1]!;
      assert.equal(mouth.type, "mouth");
      assert.equal(mouth.particles.length, [12, 24, 48][levels]);
      for (const fastened of [[], ["closed"]]) {
        const site = AutoMovieGeometryGarment.resolveSite(sites[0]!, fastened);
        assert.equal(site.type, "face");
        const row = site.particles.map((p) => rows.get(p)!);
        assert.ok(indices.some((_, i) => i % 3 === 0 && row.every((v, j) => indices[i + j] === v)));
        const frame = AutoMovieGeometryGarment.readSite(site, (particle) => {
          const at = 3 * rows.get(particle)!;
          return { x: placed[at]!, y: placed[at + 1]!, z: placed[at + 2]! };
        });
        assert.ok(frame);
        const { parts } = AutoMovieGeometryGarment.placeSolids("layer", {
          topology: surface,
          solids: [{
            id: "bead", site: "clip", mass: 0.001, radius: 0.005,
            line: [{ x: -0.005, y: 0, z: 0 }, { x: 0.005, y: 0, z: 0 }],
            forms: [{
              geometry: { type: "primitive", shape: { type: "sphere", radius: 0.01 } },
              transform: {
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            }],
          }],
        }, placed, fastened);
        assert.deepEqual(parts[0]!.transform!.translation, frame.position);
        for (let axis = 0; axis < 2; ++axis) {
          const [a, b, c] = row.map((v) => uvs[2 * v + axis]!) as [number, number, number];
          const material = a * site.weights[0] + b * site.weights[1] + c * site.weights[2];
          const expected = fastened.length ? [0.3, 0.8 / 3] : [0.1, 0.1];
          assert.ok(Math.abs(material - expected[axis]!) < 1e-12);
          assert.ok(Math.abs((b - a) * site.along[0] + (c - a) * site.along[1] - axis) < 1e-12);
        }
        if (levels && !fastened.length) assert.ok(Math.abs(frame.position.z - 0.3 / 9) > 1e-5);
      }
    }
  });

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

  it("makes an edge as thick to the inner side as half of its plies, and closed but for its last line", () => {
    for (const plies of [1, 3]) {
      const { topology, points } = sheet(3, (x, y) => [x, y, 0], plies);
      const { indices, place } = finish(topology, 1, TOLERANCE);
      const positions: Float64Array = place(points);
      const depth = (y: number): number => vertices(positions)
        .filter((one) => Math.abs(one[0] - 0.5) < 0.1 && Math.abs(one[1] - y) < 0.01)
        .reduce((most, one) => Math.max(most, -one[2]), 0);
      // The sheet is the middle of what lies there, so half of all plies lies on its inner side.
      const inner: number = plies === 1 ? 0.0005 : 0.0015;
      assert.ok(Math.abs(depth(0) - inner) < 1e-12);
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
    // The round spans the 1.5 mm from the middle of three plies of 1 mm to their inner face.
    const radius: number = 0.0015 / 2;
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

  it("keeps the lip of a hem with three plies out of the cloth below it", () => {
    // Middles of three plies and of one that touch are 2 mm apart: 1.5 mm and 0.5 mm.
    const gap: number = 0.002;
    // The hem of the upper cloth, at y = 0, lies over the middle of the lower one, whose curve rises there.
    const upper = sheet(6, (x, y) => [x, y, gap], 3);
    const lower = sheet(6, (x, y) => [x, y - 0.5, x < 0.6 ? 0 : -0.1]);
    const alone: Float64Array = finish(lower.topology, 1, TOLERANCE).place(lower.points);
    assert.ok(Math.max(...vertices(alone).map(([, , z]) => z)) > gap);
    const { surfaces, place } = finishGarments(
      [upper, lower].map(({ topology }) => ({ topology, thickness: THICKNESS })), 1, TOLERANCE);
    const [above, below] = place([upper.points, lower.points]).map(vertices) as
      [[number, number, number][], [number, number, number][]];
    // The vertices of a cloth come before those of its lips.
    const drawn: number = 13 * 13;
    const { indices } = surfaces[1]!;
    let least: number = Infinity;
    for (const [x, y, z] of above.slice(drawn))
      for (let i: number = 0; i < indices.length; i += 3) {
        const corners: number[] = indices.slice(i, i + 3);
        if (corners.some((v) => v >= drawn)) continue;
        const [a, b, c] = corners.map((v) => below[v]!) as
          [[number, number, number], [number, number, number], [number, number, number]];
        // Height of the lower face straight below the vertex of the lip, where it has one.
        const area: number = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        const s: number = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area;
        const t: number = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
        if (s < -1e-9 || t < -1e-9 || s + t > 1 + 1e-9) continue;
        least = Math.min(least, z - a[2] - s * (b[2] - a[2]) - t * (c[2] - a[2]));
      }
    // The lower cloth reaches 0.5 mm above its middle. The hem comes down to it, but not into it.
    assert.ok(least >= 0.0005 - TOLERANCE - 1e-9, `${least}`);
    assert.ok(least < 0.0006, `${least}`);
  });

  it("sizes lip turns from both free-edge endpoints even when the thickest point only appears as the second endpoint", () => {
    // Two panels sewn face-to-face along (0, 1) share edge 0:1 so free edges are [1,2], [2,0], [1,3], [3,0]:
    // physical point 0 appears only as endpoint b of directed free edges.
    const thickness: number = 0.004;
    const tolerance: number = 1e-4;
    const pliesAtZero: number = 5;
    // Five plies of 4 mm are 20 mm thick. The round spans the 10 mm on the inner side of their middle.
    const expectedRadius: number = 0.01 / 2;
    const stacks: Map<number, number> = new Map([
      [0, pliesAtZero],
      [1, 1],
      [2, 1],
      [3, 1],
    ]);
    const lip = prepareGarmentLips(
      {
        surface: {
          points: [0, 1, 2, 0, 1, 3],
          flat: [0, 0, 1, 0, 0, 1, 3, 0, 4, 0, 3, 1],
          indices: [0, 1, 2, 3, 4, 5],
          count: 4,
          creases: new Set(),
          corners: new Set(),
        },
        solved: 4,
        stacks,
        place: () => ({ flat: new Float64Array(12), bent: new Float64Array(12) }),
      },
      thickness,
      tolerance,
    );
    const xyz: Float64Array = new Float64Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      0, -1, 0,
    ]);
    const placed: Float64Array = lip.place(xyz);
    // Count lip steps generated for point 0: drawn vertices = 6; 4 physical lip points share turns each,
    // with 2 seam copies (points 0 and 1 appear on both panels) -> 6 chart lip columns * turns.
    const turns: number = (placed.length / 3 - 6) / 6;
    const sagitta: number = expectedRadius * (1 - Math.cos(Math.PI / (2 * turns)));
    assert.ok(
      sagitta <= tolerance * (1 + 1e-9),
      `lip at endpoint b missed round by ${sagitta} > ${tolerance} (turns=${turns})`,
    );
  });

  it("precomputes lip incidence and radii so place avoids rescanning interior faces and stacks", () => {
    const { topology, points } = sheet(6, (x, y) => [x, y, 0], 3);
    const flat: number[] = topology.flat.flatMap(({ x, y }) => [x, y]);
    const rawStacks: Map<number, number> = new Map(
      topology.rims[0]!.particles.map((p) => [p, topology.plies![p]!]),
    );
    let stackReads: number = 0;
    const trackedStacks: ReadonlyMap<number, number> = new Proxy(rawStacks, {
      get(target, prop, receiver) {
        if (prop === "get") {
          return (key: number): number | undefined => {
            ++stackReads;
            return target.get(key);
          };
        }
        const value: unknown = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    let indexReads: number = 0;
    const trackedIndices: readonly number[] = new Proxy(topology.indices, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++indexReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const lip = prepareGarmentLips(
      {
        surface: {
          points: topology.particles,
          flat,
          indices: trackedIndices,
          count: topology.masses.length,
          creases: new Set(),
          corners: new Set(topology.corners),
        },
        solved: topology.masses.length,
        stacks: trackedStacks,
        place: () => ({ flat: new Float64Array(0), bent: new Float64Array(0) }),
      },
      THICKNESS,
      TOLERANCE,
    );
    stackReads = 0;
    indexReads = 0;
    const xyz: Float64Array = Float64Array.from(points);
    const placed: Float64Array = lip.place(xyz);
    assert.equal(placed.length, 3 * lip.particles.length);
    assert.equal(stackReads, 0, `place read stacks ${stackReads} times`);
    assert.equal(indexReads, 0, `place read inner indices ${indexReads} times`);
  });
});
