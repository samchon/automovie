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
