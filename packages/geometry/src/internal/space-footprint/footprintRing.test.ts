import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFootprintRing, IAutoMovieSpace, IAutoMovieSurface, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { footprintRing } from "./footprintRing";

const at = (x: number, z: number, y: number = 7): IAutoMovieVector3 => ({ x, y, z });

describe("footprintRing", () => {
  test("all three space readers reuse one projection of each authored ring", () => {
    for (const n of [8, 16]) {
      let coordinates: number = 0;
      function square(x: number, z: number, size: number): IAutoMovieVector3[] {
        return [[x, z], [x + size, z], [x + size, z + size], [x, z + size]].map(([a, b]) => ({
          get x() { ++coordinates; return a!; },
          get z() { ++coordinates; return b!; },
          y: 0,
        }));
      }
      const surfaces: IAutoMovieSurface[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), kind: "deck", polygon: square(5 * i, 0, 4),
        holes: [square(5 * i + 1, 1, 2)], height: { kind: "constant", value: i },
      }));
      const space: IAutoMovieSpace = { id: "deck", surfaces, walkable: surfaces.map((s) => s.id) };
      const prepared = AutoMovieGeometrySpace.prepareSpace(space);
      const work: number = 2 * 8 * n;
      assert.equal(coordinates, work);
      const height = AutoMovieGeometrySpace.prepareHeightAt(space, prepared);
      const surface = AutoMovieGeometrySpace.prepareSurfaceAt(space, prepared);
      const walks = AutoMovieGeometrySpace.prepareIsWalkable(space, prepared);
      for (const i of [n - 1, 0, n / 2, n - 1]) {
        assert.equal(height(i * 5 + 0.5, 2), i);
        assert.equal(surface(i * 5 + 0.5, 2), surfaces[i]);
        assert.equal(walks(i * 5 + 2, 2), false);
        assert.equal(walks(i * 5 + 1, 2), true);
        assert.equal(AutoMovieGeometrySpace.footprintArea(prepared.surfaces[i]!.footprint), 12);
      }
      assert.equal(coordinates, work);
      coordinates = 0;
      assert.equal(AutoMovieGeometrySpace.prepareHeightAt(space)(0.5, 2), height(0.5, 2));
      assert.equal(AutoMovieGeometrySpace.prepareSurfaceAt(space)(0.5, 2), surface(0.5, 2));
      assert.equal(AutoMovieGeometrySpace.prepareIsWalkable(space)(2, 2), walks(2, 2));
      assert.ok(coordinates > work);
    }
  });

  test("holed area uses one stored area per ring and convex parts conserve the same region", () => {
    for (const n of [4, 8]) {
      let areas: number = 0;
      let vertices: number = 0;
      const rectangle = (x: number, z: number, width: number, height: number) =>
        [at(x, z), at(x + width, z), at(x + width, z + height), at(x, z + height)];
      const surface: IAutoMovieSurface = {
        kind: "floor", id: "holes", height: { kind: "constant", value: 0 },
        polygon: rectangle(0, 0, n * 3, 3),
        holes: Array.from({ length: n }, (_, i) => rectangle(i * 3 + 1, 1, 1, 1)),
      };
      const region = AutoMovieGeometrySpace.surfaceFootprint(surface);
      function counted(ring: IAutoMovieFootprintRing): IAutoMovieFootprintRing {
        return {
          ...ring,
          get doubleArea() { ++areas; return ring.doubleArea; },
          plan: ring.plan.map(({ x, y }) => ({ get x() { ++vertices; return x; }, y })),
        };
      }
      const footprint = { outer: counted(region.outer), holes: region.holes.map(counted) };
      assert.equal(AutoMovieGeometrySpace.footprintArea(footprint), 8 * n);
      assert.deepEqual([areas, vertices], [n + 1, 0]);
      const pieces = AutoMovieGeometrySpace.footprintConvexPieces(footprint);
      assert.ok(vertices > n + 1);
      let total: number = 0;
      let triangles: number = 0;
      for (const piece of pieces) {
        const a = piece[0]!;
        for (let i: number = 2; i < piece.length; ++i) {
          const b = piece[i - 1]!, c = piece[i]!;
          const cross: number = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
          assert.ok(cross >= 0);
          total += cross / 2;
          ++triangles;
        }
      }
      assert.equal(total, 8 * n);
      assert.ok(triangles <= 4 * (n + 1) + 2 * n - 2);
    }
  });

  test("convex parts separate valid outlines from collapsed ones at opposite scales", () => {
    for (const scale of [1e-100, 1e100]) {
      const parts = (points: IAutoMovieVector3[]) => AutoMovieGeometrySpace.footprintConvexPieces({
        outer: footprintRing(points), holes: [],
      });
      const a = at(0, 0), b = at(scale, 0);
      assert.deepEqual(parts([a, b, at(2 * scale, 0)]), []);
      const triangle = parts([a, b, at(0, scale)]);
      assert.equal(triangle.length, 1);
      assert.equal(triangle[0]!.length, 3);
      assert.equal(Math.abs(footprintRing(triangle[0]!).doubleArea), scale * scale);
    }
  });

  test("a small translated footprint retains its area and winding", () => {
    const offset: number = 1099511627776;
    const points = [
      at(offset, offset), at(offset + 1, offset),
      at(offset + 1, offset + 1), at(offset, offset + 1),
    ];
    const ring = AutoMovieGeometrySpace.footprintRing(points);
    assert.equal(ring.doubleArea, 2);
    assert.equal(AutoMovieGeometrySpace.footprintRing(points.slice().reverse()).doubleArea, -2);
    assert.equal(AutoMovieGeometrySpace.footprintArea({ outer: ring, holes: [] }), 1);
  });

  test("a ring far from the origin whose rounded area is only partly lost is summed exactly", () => {
    let lost: number = 0;
    for (let i: number = 0; i < 8; ++i) {
      const [x, z]: readonly [number, number] = [1e7 + 0.1 * i, 1.1e7 - 0.3 * i];
      const [right, far]: readonly [number, number] = [x + 30.3 + i / 7, z + 30.7 - i / 9];
      const corners = [at(x, z), at(right, z), at(right, far), at(x, far)];
      // Differences of near numbers are exact, so this rounds once.
      const exact: number = 2 * (right - x) * (far - z);
      const { doubleArea } = footprintRing(corners);
      assert.ok(Math.abs(doubleArea - exact) <= 2 ** -20 * exact, `${doubleArea} is not ${exact}`);
      const rounded: number = corners.reduce((sum, a, at) => {
        const b = corners[(at + 1) % 4]!;
        return sum + (a.x * b.z - b.x * a.z);
      }, 0);
      // The sum exceeds its own error, which is about one square metre here, and still misses more than allowed.
      assert.ok(Math.abs(rounded) > 100);
      if (Math.abs(rounded - exact) > 2 ** -20 * exact) ++lost;
    }
    assert.ok(lost > 0);
  });

  test("a ring that crosses itself far from the origin keeps the net area of its lobes", () => {
    const offset: number = 2 ** 40;
    // Lobes of equal size cancel, and the others leave the difference that the corners give near the origin.
    for (const [local, doubled] of [
      [[[0, 0], [2, 2], [2, 0], [0, 2]], 0],
      [[[0, 0], [2, 2], [2, 0], [0, 3]], 2],
      [[[0, 3], [2, 0], [2, 2], [0, 0]], -2],
    ] as const) {
      const ring = footprintRing(local.map(([x, z]) => at(offset + x, offset + z)));
      assert.equal(ring.doubleArea, doubled);
      assert.equal(AutoMovieGeometrySpace.footprintArea({ outer: ring, holes: [] }), Math.abs(doubled) / 2);
    }
  });

  test("a hole that leaves about a five hundredth of its region keeps the net area on both sides of the exact sum", () => {
    const [x, z, right, far]: readonly [number, number, number, number] = [1e7 + 0.1, 1.1e7 + 0.3, 1e7 + 1000.4, 1.1e7 + 1001.1];
    const box = (top: number) => footprintRing([at(x, z), at(right, z), at(right, top), at(x, top)]);
    const outer = box(far);
    // The rounded difference counts above 2^-10 of all doubled rings, which a strip of 2^-8 of the height gives.
    for (const part of [1.1, 0.9]) {
      const top: number = far - (part * (far - z)) / 256;
      const hole = box(top);
      const exact: number = (right - x) * (far - top);
      const share: number = exact / (Math.abs(outer.doubleArea) + Math.abs(hole.doubleArea));
      assert.equal(share > 2 ** -10, part > 1);
      const area: number = AutoMovieGeometrySpace.footprintArea({ outer, holes: [hole] });
      assert.ok(Math.abs(area - exact) <= (part > 1 ? 2 ** -10 : 1e-12) * exact, `${area} is not ${exact}`);
    }
  });

  test("a probe beside a slanted edge is on the rim exactly up to its width", () => {
    const place = AutoMovieGeometrySpace.prepareFootprintRingPlacement(footprintRing([at(0, 0), at(3, 1), at(1, 4)]));
    // Half of the greater side of the box is 2.
    const rim: number = 2e-12;
    const whole = (value: number): bigint => BigInt(value * 2 ** 110);
    const seen = new Set<string>();
    for (const side of [1, -1])
      for (let step: number = -40; step <= 40; ++step) {
        const x: number = 1.5 + side * rim / Math.sqrt(10) + step * 2 ** -52;
        const y: number = 0.5 - side * rim * 3 / Math.sqrt(10);
        // The square of the distance from the edge along (3, 1) is the square of this product over 10.
        const cross: bigint = 3n * whole(y) - whole(x);
        const near: boolean = cross * cross <= 10n * whole(rim) * whole(rim);
        const expected: string = near ? "boundary" : cross > 0n ? "inside" : "outside";
        assert.equal(place(x, y), expected, `${side}, ${step}`);
        seen.add(expected);
      }
    assert.equal(seen.size, 3);
  });

  test("a point reads the corners of the hole around it alone", () => {
    for (const n of [16, 32]) {
      const reads: number[] = Array.from({ length: n }, () => 0);
      const square = (x: number, z: number, size: number) => [at(x, z), at(x + size, z), at(x + size, z + size), at(x, z + size)];
      const region = {
        outer: footprintRing([at(0, 0), at(4 * n, 0), at(4 * n, 4), at(0, 4)]),
        holes: reads.map((_, i) => {
          const ring = footprintRing(square(4 * i + 1, 1, 2));
          return { ...ring, plan: ring.plan.map(({ x, y }) => ({ get x() { ++reads[i]!; return x; }, y })) };
        }),
      };
      const contains = AutoMovieGeometrySpace.prepareFootprintContains(region);
      for (const i of [0, n / 2, n - 1]) {
        reads.fill(0);
        assert.equal(contains(4 * i + 2, 2.1), false);
        assert.ok(reads[i]! > 0);
        assert.ok(reads.every((count, hole) => hole === i || count === 0));
        reads.fill(0);
        assert.equal(contains(4 * i + 0.5, 2.1), true);
        assert.ok(reads.every((count) => count === 0));
      }
    }
  });

  test("the interior point of a convex and of a bent ring stays inside far from the origin", () => {
    const offset: number = 2 ** 40;
    const inside = (local: readonly (readonly [number, number])[]) => {
      const point = AutoMovieGeometrySpace.footprintInteriorPoint({
        outer: footprintRing(local.map(([x, z]) => at(offset + x / 16, offset + z / 16))), holes: [],
      });
      assert.ok(point !== null);
      return [16 * (point.x - offset), 16 * (point.z - offset)] as const;
    };
    const [x, z] = inside([[0, 0], [3, 0], [0, 3]]);
    assert.ok(x > 0 && z > 0 && x + z < 3, `${x}, ${z}`);
    const [u, v] = inside([[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4]]);
    assert.ok(u > 0 && v > 0 && Math.min(u, v) < 1 && Math.max(u, v) < 4, `${u}, ${v}`);
  });

  test("pieces, interior point and placement follow an edit and come back with its undo", () => {
    const points = [[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4]].map(([x, z]) => ({ x: x!, y: 0, z: z! }));
    const read = () => {
      const footprint = { outer: footprintRing(points), holes: [] };
      const place = AutoMovieGeometrySpace.prepareFootprintRingPlacement(footprint.outer);
      return {
        pieces: AutoMovieGeometrySpace.footprintConvexPieces(footprint),
        point: AutoMovieGeometrySpace.footprintInteriorPoint(footprint),
        places: [place(3, 0.5), place(3, 1), place(3, 2)],
        place,
      };
    };
    const before = read();
    assert.deepEqual(before.places, ["inside", "boundary", "outside"]);
    points[2]!.z = 3;
    points[3]!.z = 3;
    const edited = read();
    assert.deepEqual(edited.places, ["inside", "inside", "inside"]);
    assert.notDeepEqual(edited.pieces, before.pieces);
    assert.notDeepEqual(edited.point, before.point);
    // What was prepared before the edit keeps its own ring.
    assert.equal(before.place(3, 2), "outside");
    points[2]!.z = 1;
    points[3]!.z = 1;
    const undone = read();
    assert.deepEqual([undone.pieces, undone.point, undone.places], [before.pieces, before.point, before.places]);
  });

  test("a ray crosses only its local edges on a long subdivided outline", () => {
    for (const n of [64, 128]) {
      const side = Array.from({ length: n }, (_, z) => at(0, z));
      const ring = footprintRing([...side, ...side.map(({ z }) => at(2, z)).reverse()]);
      let reads: number = 0;
      const place = AutoMovieGeometrySpace.prepareFootprintRingPlacement({
        ...ring,
        plan: ring.plan.map(({ x, y }) => ({ get x() { ++reads; return x; }, y })),
      });
      reads = 0;
      assert.equal(place(1, 10.5), "inside");
      assert.ok(reads <= 6);
      assert.equal(place(2, 10.5), "boundary");
      assert.equal(place(2 + 1e-8, 10.5), "outside");
    }
  });

  test("projects to the XZ plan and keeps the borrowed points", () => {
    const points: IAutoMovieVector3[] = [at(0, 0), at(2, 0), at(2, 3), at(0, 3)];
    const ring: IAutoMovieFootprintRing = footprintRing(points);
    assert.equal(ring.points, points);
    assert.deepEqual(ring.plan, [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 3 },
      { x: 0, y: 3 },
    ]);
    // Twice the 2 x 3 rectangle's area, positive for counterclockwise (x, z).
    assert.equal(ring.doubleArea, 12);
  });

  test("signs the untranslated shoelace by winding and gives degenerate rings zero", () => {
    assert.equal(footprintRing([at(0, 3), at(2, 3), at(2, 0), at(0, 0)]).doubleArea, -12);
    // A translated square keeps its area while every product stays exact.
    assert.equal(footprintRing([at(1000, 1000), at(1001, 1000), at(1001, 1001), at(1000, 1001)]).doubleArea, 2);
    assert.equal(footprintRing([at(0, 0), at(1, 1), at(2, 2)]).doubleArea, 0);
    assert.deepEqual(footprintRing([]), { points: [], plan: [], doubleArea: 0 });
  });
});
