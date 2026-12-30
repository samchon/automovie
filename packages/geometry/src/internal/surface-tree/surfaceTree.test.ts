import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { countSurfaceTurns } from "./countSurfaceTurns";
import { crossTriangles } from "./crossTriangles";
import { poseRayHierarchy } from "./poseRayHierarchy";
import { prepareNearestSurfaceSearch } from "./prepareNearestSurfaceSearch";
import { visitRayHierarchyPairs } from "./visitRayHierarchyPairs";
import { visitSurfaceWithin } from "./visitSurfaceWithin";

interface ISurface {
  readonly positions: number[];
  readonly indices: number[];
}

/** A cube of side 2 about the origin, whose level faces and shared corners a ray along X meets. */
const CUBE: ISurface = {
  positions: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [i & 1, (i >> 1) & 1, i >> 2].map((bit) => 2 * bit - 1)),
  indices: [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4,
    2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ],
};

/** A closed ball of `sides` by `bands`, uneven along each axis. */
function ball(sides: number, bands: number): ISurface {
  const positions: number[] = [0, -1.3, 0, 0, 1.3, 0];
  const indices: number[] = [];
  const at = (band: number, side: number): number =>
    band === 0 ? 0 : band === bands ? 1 : 2 + (band - 1) * sides + (side % sides);
  for (let band: number = 1; band < bands; ++band)
    for (let side: number = 0; side < sides; ++side) {
      const [down, around] = [(Math.PI * band) / bands, (2 * Math.PI * side) / sides];
      positions.push(0.8 * Math.sin(down) * Math.cos(around), -1.3 * Math.cos(down), 1.1 * Math.sin(down) * Math.sin(around));
    }
  for (let band: number = 0; band < bands; ++band)
    for (let side: number = 0; side < sides; ++side) {
      const [a, b, c, d] = [at(band, side), at(band, side + 1), at(band + 1, side), at(band + 1, side + 1)];
      if (band > 0) indices.push(a, c, b);
      if (band + 1 < bands) indices.push(b, c, d);
    }
  return { positions, indices };
}

function treeOf({ positions, indices }: ISurface): IRayHierarchy {
  return buildRayHierarchy(positions, indices);
}

/** The solid angle of all triangles seen from a point, over that of a full turn. */
function winding({ positions, indices }: ISurface, point: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((axis) =>
      positions[3 * indices[i + k]! + axis]! - point[axis]!)) as [number[], number[], number[]];
    const dot = (p: number[], q: number[]): number => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
    const [la, lb, lc] = [a, b, c].map((p) => Math.sqrt(dot(p, p))) as [number, number, number];
    const volume: number = a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
      a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
    sum += 2 * Math.atan2(volume, la * lb * lc + dot(a, b) * lc + dot(a, c) * lb + dot(b, c) * la);
  }
  return sum / (4 * Math.PI);
}

const SCATTER: readonly AutoMovieVector3Tuple[] = Array.from({ length: 200 }, (_, i) => [
  1.5 * Math.sin(3.1 * i), 1.5 * Math.sin(5.3 * i + 1), 1.5 * Math.sin(7.7 * i + 2),
]);

describe("countSurfaceTurns", () => {
  test("agrees with the solid angle of all triangles inside and outside", () => {
    for (const surface of [CUBE, ball(14, 9)]) {
      const tree: IRayHierarchy = treeOf(surface);
      const turns: number[] = SCATTER.map((point) => countSurfaceTurns(tree, ...point)!);
      assert.deepEqual(turns.map((one) => one + 0), SCATTER.map((point) => Math.round(winding(surface, point)) + 0));
      assert.ok(turns.includes(0) && turns.includes(1));
    }
  });

  test("tells a point level with corners, edges and faces, and none on a face that the ray meets", () => {
    const tree: IRayHierarchy = treeOf(CUBE);
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        assert.equal(countSurfaceTurns(tree, 1.5, y, z), 0);
        assert.equal(countSurfaceTurns(tree, -1.5, y, z), 0, `${y}, ${z}`);
      }
    // The middle lies level with the diagonals of two faces.
    assert.equal(countSurfaceTurns(tree, 0, 0, 0), 1);
    assert.equal(countSurfaceTurns(tree, 1, 0.5, 0.25), null);
    assert.equal(countSurfaceTurns(tree, -1, 0.5, 0.25), null);
  });

  test("counts two bodies in one another twice and one turned inside out backward", () => {
    const { positions, indices } = CUBE;
    const both: ISurface = {
      positions: [...positions, ...positions.map((value) => value / 2)],
      indices: [...indices, ...indices.map((index) => index + 8)],
    };
    assert.equal(countSurfaceTurns(treeOf(both), 0.1, 0.2, 0.3), 2);
    assert.equal(countSurfaceTurns(treeOf({ positions, indices: [...indices].reverse() }), 0.1, 0.2, 0.3), -1);
    assert.equal(countSurfaceTurns(buildRayHierarchy([], []), 0, 0, 0), 0);
  });
});

/** The share of a segment at a triangle, asked by a triangle without a third side. */
function crossSegment(ends: readonly number[], corner: readonly number[], at: number): number {
  const out: Float64Array = new Float64Array(12);
  crossTriangles([...ends, ...ends.slice(3)], 0, corner, at, out);
  return out[0]!;
}

describe("crossTriangles", () => {
  const corner: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const cross = (...ends: readonly number[]): number => crossSegment(ends, corner, 0);

  test("tells the share of the way at the triangle", () => {
    assert.equal(cross(0.25, 0.25, 3, 0.25, 0.25, -1), 0.75);
    assert.equal(cross(0.25, 0.25, -1, 0.25, 0.25, 3), 0.25);
    assert.equal(cross(2, 2, 3, 2, 2, -1), -1);
    assert.equal(cross(0.25, 0.25, 3, 0.25, 0.25, 1), -1);
    // In the plane, and through one without area.
    assert.equal(cross(-1, 0.25, 0, 1, 0.25, 0), -1);
    assert.equal(crossSegment([0, 0, 1, 0, 0, -1], [0, 0, 0, 1, 0, 0, 2, 0, 0], 0), -1);
  });

  test("lets an end on the plane pass on one side alone", () => {
    assert.equal(cross(0.25, 0.25, 0, 0.25, 0.25, 1), -1);
    assert.equal(cross(0.25, 0.25, 0, 0.25, 0.25, -1), 0);
    assert.equal(cross(0.25, 0.25, -1, 0.25, 0.25, 0), 1);
  });

  test("passes each triangle at a shared edge, the same 1 km away", () => {
    for (const far of [0, 1000]) {
      const near: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0].map((value) => value + far);
      const ends: number[] = [0.5, 0.5, 1, 0.5, 0.5, -1].map((value) => value + far);
      assert.deepEqual([crossSegment(ends, near, 0), crossSegment(ends, near, 9)], [0.5, 0.5]);
    }
  });

  test("asks every edge by the rule of the sides, in planes and without an area too", () => {
    /** Six times the volume of a tetrahedron, exact for small whole numbers. */
    const volume = (p: readonly number[], a: readonly number[], b: readonly number[], c: readonly number[]): number => {
      const [u, v, w] = [a, b, c].map((q) => q.map((value, axis) => value - p[axis]!)) as [number[], number[], number[]];
      return u[0]! * (v[1]! * w[2]! - v[2]! * w[1]!) + u[1]! * (v[2]! * w[0]! - v[0]! * w[2]!) +
        u[2]! * (v[0]! * w[1]! - v[1]! * w[0]!);
    };
    /** What one edge has to tell, by the definition: 0 for no crossing, else the turn. */
    const turnOf = (p: readonly number[], q: readonly number[], [a, b, c]: readonly number[][]): number => {
      const [start, end] = [volume(p, a!, b!, c!) > 0, volume(q, a!, b!, c!) > 0];
      if (start === end) return 0;
      const around: number[] = [[b!, c!], [c!, a!], [a!, b!]].map(([r, s]) => Math.sign(volume(p, q, r!, s!)));
      return around.includes(1) && around.includes(-1) ? 0 : start ? 1 : -1;
    };
    const out: Float64Array = new Float64Array(12);
    const seen: Map<number, number> = new Map();
    let state: number = 7;
    const draw = (): number[] => Array.from({ length: 3 }, () => (state = (state * 48271) % 2147483647) % 4);
    for (let i: number = 0; i < 4000; ++i) {
      const one: number[][] = [draw(), draw(), draw()];
      const other: number[][] = [draw(), draw(), draw()];
      const any: boolean = crossTriangles([9, ...one.flat()], 1, other.flat(), 0, out);
      const expected: number[] = [[one, other], [other, one]].flatMap(([mover, holder]) =>
        [0, 1, 2].map((k) => turnOf(mover![k]!, mover![(k + 1) % 3]!, holder!)));
      assert.deepEqual([0, 1, 2, 3, 4, 5].map((k) => out[2 * k + 1]! + 0), expected.map((turn) => turn + 0), `${one}; ${other}`);
      for (const [k, turn] of expected.entries()) assert.equal(out[2 * k]! >= 0, turn !== 0);
      assert.equal(any, expected.some((turn) => turn !== 0));
      const crossings: number = expected.filter((turn) => turn !== 0).length;
      seen.set(crossings, (seen.get(crossings) ?? 0) + 1);
    }
    assert.ok([0, 1, 2, 3].every((crossings) => seen.get(crossings)! > 20), `${[...seen]}`);
  });

  test("asks three signs for two triangles in one plane, and six before any edge", () => {
    let reads: number = 0;
    const counted = (values: readonly number[]): ArrayLike<number> =>
      new Proxy(values, {
        get: (target: readonly number[], key: string | symbol): unknown => {
          ++reads;
          return Reflect.get(target, key);
        },
      });
    const out: Float64Array = new Float64Array(12);
    const ask = (one: readonly number[], other: readonly number[]): number => {
      reads = 0;
      crossTriangles(counted(one), 0, counted(other), 0, out);
      return reads;
    };
    const turned = (values: readonly number[]): number[] => values.map((_, i) => {
      const [x, y, z] = values.slice(i - (i % 3));
      return [0.6 * x! - 0.8 * z!, y!, 0.8 * x! + 0.6 * z!][i % 3]!;
    });
    // A sign reads four points, and the area of a triangle at most three times three pairs.
    const flat: readonly number[] = [0.2, 0.2, 0, 1, 0.3, 0, 0.1, 0.9, 0];
    assert.ok(ask(flat, corner) <= 3 * 12 + 18, `${reads} reads`);
    assert.ok(ask(turned(flat), turned(corner)) <= 6 * 12 + 18, `${reads} reads`);
    assert.equal(ask([0, 0, 1, 1, 0, 1, 0, 1, 2], corner), 3 * 12);
    // An edge that goes through asks for its place.
    assert.ok(ask([0.2, 0.2, -1, 0.3, 0.2, 1, 0.2, 0.3, 1], corner) > 6 * 12);
  });
});

describe("a surface that moves in its tree", () => {
  const surface: ISurface = ball(24, 14);
  const bent: number[] = surface.positions.map((value, i) =>
    i % 3 === 0 ? value + 0.4 * surface.positions[i + 1]! ** 2 + 5 : value);

  test("the nearest search reads the new places and may stop at a point near enough", () => {
    const tree: IRayHierarchy = treeOf(surface);
    const find: ReturnType<typeof prepareNearestSurfaceSearch> = prepareNearestSurfaceSearch(tree);
    const before: number = find([5, 0, 0])!.distance;
    poseRayHierarchy(tree, bent, surface.indices);
    const anew: ReturnType<typeof prepareNearestSurfacePoint> = prepareNearestSurfacePoint(bent, surface.indices);
    assert.ok(Math.abs(before - 4.2) < 1e-12);
    for (const [x, y, z] of SCATTER) {
      const point: AutoMovieVector3Tuple = [x + 5, y, z];
      assert.deepEqual(find(point), anew(point));
      const { distance } = anew(point)!;
      const early: number = find(point, { enough: 2 * distance })!.distance;
      assert.ok(early >= distance && early <= 2 * distance);
      assert.equal(find(point, { enough: distance / 2 })!.distance, distance);
    }
  });

  test("an inclusive walk and nearest query give the same interior weights at the radius", () => {
    const tree = buildRayHierarchy([-3, -3, 0, 3, -3, 0, 0, 3, 0], [0, 1, 2]);
    const point: AutoMovieVector3Tuple = [0.1, 0.2, 1];
    const find = prepareNearestSurfaceSearch(tree);
    const expected = find(point)!.weights;
    let visits: number = 0;
    visitSurfaceWithin(tree, point, 1, (_, weights) => {
      ++visits;
      assert.deepEqual([...weights], expected);
      return true;
    });
    assert.equal(visits, 1);
    assert.deepEqual(find(point, { within: 1 })!.weights, expected);
  });

  test("the walk about a point meets the triangles within reach, once each, and stops when told", () => {
    const tree: IRayHierarchy = treeOf(surface);
    const each = Array.from(tree.order, (_, k: number): ReturnType<typeof prepareNearestSurfaceSearch> => {
      const corners: number[] = Array.from(tree.corner.slice(9 * k, 9 * k + 9));
      return prepareNearestSurfaceSearch(treeOf({ positions: corners, indices: [0, 1, 2] }));
    });
    for (const point of SCATTER.slice(0, 40))
      for (const reach of [0.05, 0.4]) {
        const met: number[] = [];
        assert.equal(visitSurfaceWithin(tree, point, reach, (k, weights) => {
          assert.deepEqual([...weights], each[k]!(point)!.weights);
          return met.push(k) > 0;
        }), true);
        const wanted: number[] = each.flatMap((find, k) => find(point)!.distance <= reach ? [k] : []);
        assert.deepEqual(met.sort((a, b) => a - b), wanted);
      }
    let seen: number = 0;
    assert.equal(visitSurfaceWithin(tree, [0, 0, 0], 9, () => ++seen < 3), false);
    assert.equal(seen, 3);
    assert.equal(visitSurfaceWithin(buildRayHierarchy([], []), [0, 0, 0], 9, () => false), true);
  });

  test("the walk over two trees meets the pairs whose boxes meet, once each, and stops when told", () => {
    const [one, other]: [IRayHierarchy, IRayHierarchy] = [treeOf(surface), treeOf(CUBE)];
    poseRayHierarchy(one, bent.map((value, i) => i % 3 === 0 ? value - 4 : value), surface.indices);
    const extent = ({ corner }: IRayHierarchy, k: number): readonly (readonly [number, number])[] => [0, 1, 2].map((axis) => {
      const values: number[] = [0, 3, 6].map((i) => corner[9 * k + i + axis]!);
      return [Math.min(...values), Math.max(...values)];
    });
    for (const reach of [0, 0.3]) {
      const wanted: string[] = [];
      for (const k of one.order.keys())
        for (const l of other.order.keys())
          if (extent(one, k).every(([low, high], axis) => {
            const [from, to] = extent(other, l)[axis]!;
            return low - to <= reach && from - high <= reach;
          })) wanted.push(`${k} ${l}`);
      const met: string[] = [];
      assert.equal(visitRayHierarchyPairs(one, other, reach, (k, l) => met.push(`${k} ${l}`) > 0), true);
      assert.ok(met.length > 0 && met.length < one.order.length * other.order.length);
      assert.deepEqual(met.sort(), wanted.sort());
    }
    let seen: number = 0;
    assert.equal(visitRayHierarchyPairs(one, other, 0, () => ++seen < 3), false);
    assert.equal(seen, 3);
    assert.equal(visitRayHierarchyPairs(one, buildRayHierarchy([], []), 0, () => false), true);
  });
});
