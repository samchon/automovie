import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createRandom } from "../counter-random/createRandom";
import { assembleSeparationCore } from "./assembleSeparationCore";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { nearestSupportPlane } from "./nearestSupportPlane";
import { prepareFacetSupport } from "./prepareFacetSupport";
import { prepareGridSupport } from "./prepareGridSupport";
import { separateCores } from "./separateCores";

type Point = readonly [bigint, bigint, bigint];
const dot = (a: Point, b: Point): bigint => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const furthest = (points: readonly Point[], axis: Point): Point =>
  points.reduce((best, point) => dot(point, axis) > dot(best, axis) ? point : best);
const box = (low: Point, high: Point): Point[] =>
  Array.from({ length: 8 }, (_, i) => [i & 1 ? high[0] : low[0], i & 2 ? high[1] : low[1], i & 4 ? high[2] : low[2]]);

/** Two prisms of unit radius and a given half length some way apart, asked for the supports of their difference. */
function pairPrisms(
  sides: number, apart: number, length: number,
): { plane: ReturnType<typeof nearestSupportPlane>; supports: number; unit: bigint } {
  const rim = Array.from({ length: sides }, (_, i) => 2 * Math.PI * (i + 0.5) / sides);
  const prism = rim.flatMap((turn) => [-length, length].flatMap((z) => [Math.cos(turn), Math.sin(turn), z]));
  const [unit, shift, ...grid] = finiteBinary64Grid([1, apart, ...prism]) as [bigint, bigint, ...bigint[]];
  const points = Array.from({ length: 2 * sides }, (_, i): Point => [grid[3 * i]!, grid[3 * i + 1]!, grid[3 * i + 2]!]);
  let supports = 0;
  const plane = nearestSupportPlane((axis) => {
    ++supports;
    const far = furthest(points, axis), near = furthest(points, [-axis[0], -axis[1], -axis[2]]);
    return [far[0] - near[0] + shift, far[1] - near[1], far[2] - near[2]];
  });
  return { plane, supports, unit };
}

describe("nearestSupportPlane", () => {
  it("prunes exact support products while preserving the first tied corner", () => {
    for (const sides of [128, 256]) {
      const ring = Array.from({ length: sides }, (_, i) => 2 * Math.PI * i / sides);
      const points = ring.flatMap((angle) => [-1n, 1n].map((z): Point =>
        [BigInt(Math.round(1e8 * Math.cos(angle))), BigInt(Math.round(1e8 * Math.sin(angle))), z]));
      let reads = 0;
      const read = prepareGridSupport(new Proxy(points, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      }));
      for (const axis of points) assert.equal(read(axis), furthest(points, axis));
      // Include the four cold queries, median partitions and box construction.
      const scan = points.length ** 2;
      assert.ok(reads < scan / 2, sides + " sides: " + reads + " point reads against " + scan);
    }
  });

  it("keeps the first support across tied branches and cancelling projections", () => {
    const random = createRandom("facet-support");
    for (const count of [65, 131, 256]) {
      const points = Array.from({ length: count }, (_, i) => {
        const x = Math.round(16 * random.float(i));
        return [x, x + (i % 3) * Number.EPSILON, i % 7];
      });
      const support = prepareFacetSupport(Float64Array.from(points.flat()));
      for (const x of [-1, 0, 1])
        for (const y of [-1, 0, 1])
          for (const z of [-1, 0, Number.EPSILON, 1]) {
            const dots = points.map((p) => p[0]! * x + p[1]! * y + p[2]! * z);
            assert.equal(support(x, y, z), dots.indexOf(Math.max(...dots)));
          }
    }
  });

  it.each([
    { x: 0, y: 0, z: 0, w: 1 },
    { x: 0.6, y: 0, z: 0, w: 0.8 },
    { x: 0.5, y: -0.5, z: 0.5, w: 0.5 },
    { x: 0.28, y: 0.96, z: 0, w: 0 },
  ])("skips whole parallel edge families on deep coaxial prisms turned by %j", (rotation) => {
    const failures: string[] = [];
    for (const n of [128, 256]) {
      const ring = Array.from({ length: n }, (_, i) => i);
      const radial = (angle: number) => ({ x: Math.cos(angle), y: Math.sin(angle), z: 0 });
      const points = [-8, 8].flatMap((z) =>
        ring.map((i) => ({ ...radial(2 * Math.PI * (i + 0.5) / n), z })));
      const core = assembleSeparationCore(
        { position: { x: 0, y: 0, z: 0 }, rotation },
        points,
        [...ring.map((i) => [i, (i + 1) % n, n + (i + 1) % n, n + i]),
          [...ring].reverse(), ring.map((i) => n + i)],
        [...ring.map((i) => radial(2 * Math.PI * (i + 1) / n)),
          { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }],
        0,
      );
      let reads = 0;
      const work = createSeparationWorkspace([core]);
      work.edges[1] = new Proxy(work.edges[1], {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      const frame = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
      const out = createSeparation();
      assert.ok(separateCores(core, frame, 0, core, frame, 0, Infinity, work, out, true));
      assert.ok(Math.abs(out.distance + 2 * Math.cos(Math.PI / n)) < 16 * Number.EPSILON);
      // One frame transform and direction scan per retained edge, with
      // space for the other two families. A full product costs >= 6 n².
      if (reads >= 360 * n) failures.push(n + " sides used " + reads + " edge reads");
    }
    assert.deepEqual(failures, []);
  });

  it("keeps edge tests for tilted prisms and rejects unequal caps", () => {
    const n = 16;
    const ring = Array.from({ length: n }, (_, i) => i);
    const upright = { x: 0, y: 0, z: 0, w: 1 };
    const tilted = { x: 0.6, y: 0, z: 0, w: 0.8 };
    const position = { x: 0, y: 0, z: 0 };
    const frame = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
    const turn = Float64Array.of(0, 0, 0, 0.6, 0, 0, 0.8);
    const radial = (i: number, z: number, scale = 1) => ({
      x: scale * Math.cos(2 * Math.PI * i / n),
      y: scale * Math.sin(2 * Math.PI * i / n),
      z,
    });
    const prism = (rotation: typeof upright, scale = 1) => {
      const slope = (1 - scale) * Math.cos(Math.PI / n) / 16;
      const length = Math.hypot(1, slope);
      return assembleSeparationCore(
        { position, rotation },
        [-8, 8].flatMap((z) => ring.map((i) => radial(i + 0.5, z, z < 0 ? 1 : scale))),
        [...ring.map((i) => [i, (i + 1) % n, n + (i + 1) % n, n + i]),
          [...ring].reverse(), ring.map((i) => n + i)],
        [...ring.map((i) => radial(i + 1, slope / length, 1 / length)),
          { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }],
        0,
      );
    };
    const a = prism(upright);
    assert.equal(a.extrusion, "z");
    assert.equal(prism(tilted, 1 + Number.EPSILON).extrusion, undefined);
    for (const [b, pose] of [[prism(tilted), frame], [prism(upright), turn]] as const) {
      const work = createSeparationWorkspace([a, b]);
      let reads = 0;
      work.edges[1] = new Proxy(work.edges[1], {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      const out = createSeparation();
      assert.ok(separateCores(a, frame, 0, b, pose, 0, Infinity, work, out, true));
      assert.ok(reads > 0);
      assert.ok(Math.abs(out.distance + 2 * Math.cos(Math.PI / n)) < 16 * Number.EPSILON);
    }
  });

  it("limits corner visits through the full shallow prism contact search", () => {
    for (const n of [128, 256]) {
      const ring = Array.from({ length: n }, (_, i) => i);
      const radial = (angle: number) => ({ x: Math.cos(angle), y: Math.sin(angle), z: 0 });
      const points = [-1, 1].flatMap((z) =>
        ring.map((i) => ({ ...radial(2 * Math.PI * (i + 0.5) / n), z })));
      const core = assembleSeparationCore(
        { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        points,
        [...ring.map((i) => [i, (i + 1) % n, n + (i + 1) % n, n + i]),
          [...ring].reverse(), ring.map((i) => n + i)],
        [...ring.map((i) => radial(2 * Math.PI * (i + 1) / n)),
          { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }],
        0,
      );
      let reads = 0;
      const counted = { ...core, vertices: new Proxy(core.vertices, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }) };
      const work = createSeparationWorkspace([counted]);
      const a = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
      const b = a.slice();
      b[0] = 2 * Math.cos(Math.PI / n) - powerOfTwo(-40);
      const out = createSeparation();
      // Scanning every opposite vertex once per face alone costs 4n(n+2) projections.
      const scan = 3 * 4 * n * (n + 2);
      const counts: number[] = [];
      for (const met of [false, true]) {
        reads = 0;
        assert.ok(separateCores(counted, a, 0, counted, b, 0, Infinity, work, out, met));
        assert.ok(Math.abs(out.distance + powerOfTwo(-40)) < 4 * Number.EPSILON);
        assert.ok(out.normal.x > 1 - 4 * Number.EPSILON);
        counts.push(reads);
      }
      assert.ok(counts.every((count) => count < scan / 2), `${n} sides: ${counts} reads against ${scan}`);
    }
  });

  it("finds the nearest side of a box from anywhere inside it and on it", () => {
    for (const [low, high, height, axis] of [
      [[-5n, -7n, -9n], [3n, 8n, 6n], 3n, [1n, 0n, 0n]],
      [[-5n, -2n, -9n], [3n, 8n, 6n], 2n, [0n, -1n, 0n]],
      [[-5n, -7n, 0n], [3n, 8n, 6n], 0n, [0n, 0n, -1n]],
    ] as const) {
      const points = box(low, high);
      const plane = nearestSupportPlane((way) => furthest(points, way))!;
      const length = dot(plane.normal, axis);
      assert.ok(length > 0n);
      assert.deepEqual(plane.normal, axis.map((value) => value * length));
      assert.equal(plane.height, height * length);
    }
  });

  it("supports the whole set and leaves no nearer plane among its faces", () => {
    const random = createRandom("nearest-support-plane");
    let drawn = 0;
    for (let round = 0; round < 12; ++round) {
      const points = Array.from({ length: 12 }, (): Point => {
        const draw = (): bigint => BigInt(Math.round(2000 * random.float(drawn++) - 1000));
        return [draw(), draw(), draw()];
      });
      points.push([0n, 0n, 0n]);
      const { normal, height } = nearestSupportPlane((axis) => furthest(points, axis))!;
      const square = dot(normal, normal);
      assert.equal(dot(furthest(points, normal), normal), height);
      assert.ok(height >= 0n);
      // Every plane through three corners that leaves all others on one side is a face.
      for (const a of points)
        for (const b of points)
          for (const c of points) {
            const u = b.map((value, k) => value - a[k]!), v = c.map((value, k) => value - a[k]!);
            const way: Point = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
            const level = dot(a, way);
            if (dot(way, way) === 0n || dot(furthest(points, way), way) !== level) continue;
            assert.ok(level * level * square >= height * height * dot(way, way));
          }
    }
  });

  it("answers nothing for a set without volume", () => {
    for (const points of [
      [[0n, 0n, 0n]], [[-1n, 0n, 0n], [2n, 0n, 0n]], [[-1n, -1n, -1n], [2n, 2n, 2n]],
      [[-1n, -1n, 0n], [2n, 0n, 2n], [0n, 2n, 2n], [-1n, -1n, -0n]],
    ] satisfies Point[][])
      assert.equal(nearestSupportPlane((axis) => furthest(points, axis)), undefined);
  });

  it("asks for no more supports in proportion to the sides of two prisms that touch", () => {
    const counts = [64, 128, 256, 512].map((sides) => {
      // The middles of two flat sides meet, a hair closer than their apothems.
      const { plane, supports, unit } = pairPrisms(sides, 2 * Math.cos(Math.PI / sides) - powerOfTwo(-40), 1);
      const { normal, height } = plane!;
      const depth = Number(height * height * 1_000_000_000_000n / (dot(normal, normal) * unit * unit / (1n << 80n))) / 1e12;
      assert.ok(Math.abs(Math.sqrt(depth) - 1) < 1e-3, `${sides} sides leave ${depth}`);
      return supports;
    });
    // Doubling the sides may add a few rounds of refinement near the contact, but no share of the sides.
    for (let i = 1; i < counts.length; ++i) assert.ok(counts[i]! <= counts[i - 1]! + 12, counts.join());
    assert.ok(counts.at(-1)! < 100, counts.join());
  });

  it("asks for a fixed number of supports a side where two prisms on one axis are as deep all around", () => {
    for (const sides of [32, 64]) {
      const { plane, supports, unit } = pairPrisms(sides, 0, 8);
      const { normal, height } = plane!;
      const depth = Number(height * height * 1_000_000_000_000n / (dot(normal, normal) * unit * unit)) / 1e12;
      assert.ok(Math.abs(Math.sqrt(depth) - 2 * Math.cos(Math.PI / sides)) < 1e-9);
      assert.ok(supports <= 6 * sides, `${supports} supports for ${sides} sides`);
    }
  });
});
