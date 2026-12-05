import { AutoMovieEngineGeometry as Geometry, AutoMovieEnginePlanarRegion as Region } from "@automovie/engine";
import type { IAutoMovieProfilePoint, IAutoMovieRegionTriangulation } from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("planar region triangulation", () => {
  test("canonicalizes winding without losing original vertex indices", () => {
    const outer = square(0, 4);
    const hole = square(1, 2);
    const plan = Region.triangulate({ outer, holes: [hole] });
    assert.deepEqual(plan.sourceIndices, [0, 1, 2, 3, 7, 6, 5, 4]);
    assert.deepEqual(plan.points, [...outer, ...[...hole].reverse()]);
    assert.deepEqual(plan.rings, [{ start: 0, count: 4 }, { start: 4, count: 4 }]);
    assert.equal(plan.area, 15);
    checkCoveredArea(plan, 15);
    plan.points[0]!.x = 999;
    assert.deepEqual(outer, square(0, 4));
    assert.deepEqual(hole, square(1, 2));
    assert.deepEqual(Region.triangulate({ outer, holes: [hole] }).points, [
      ...outer, ...[...hole].reverse(),
    ]);
  });

  test("keeps separate source ranges for two holes with opposite input winding", () => {
    const outer = square(-4, 4);
    const first = [p(-3, -1), p(-1, -1), p(-2, 1)];
    const second = [p(1, -1), p(1, 1), p(3, 1), p(3, -1)];
    const clockwise = [...outer].reverse();
    const plan = Region.triangulate({ outer: clockwise, holes: [first, second] });
    assert.deepEqual(plan.sourceIndices, [3, 2, 1, 0, 6, 5, 4, 7, 8, 9, 10]);
    assert.deepEqual(plan.rings, [
      { start: 0, count: 4 }, { start: 4, count: 3 }, { start: 7, count: 4 },
    ]);
    assert.deepEqual(plan.points, [...outer, ...[...first].reverse(), ...second]);
    checkCoveredArea(plan, 58);
    assert.deepEqual(Region.triangulate({ outer: first }).triangles, [0, 1, 2]);
    assert.deepEqual(Region.triangulate({ outer, holes: [] }).sourceIndices, [0, 1, 2, 3]);
  });

  test("keeps one canonical layout, source identities and triangles for every input winding", () => {
    const rings = [square(-4, 4), [p(-3, -1), p(-1, -1), p(-2, 1)], [p(1, -1), p(1, 1), p(3, 1), p(3, -1)]];
    const before = structuredClone(rings);
    const canonical = [...rings[0]!, ...[...rings[1]!].reverse(), ...rings[2]!];
    const normal = Region.triangulate({ outer: rings[0]!, holes: rings.slice(1) });
    for (let mask: number = 0; mask < 8; ++mask) {
      const input = rings.map((ring, at) => ((mask >> at) & 1) === 0 ? [...ring] : [...ring].reverse());
      const plan = Region.triangulate({ outer: input[0]!, holes: input.slice(1) });
      assert.deepEqual(plan.sourceIndices, [
        ...((mask & 1) === 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]),
        ...((mask & 2) === 0 ? [6, 5, 4] : [4, 5, 6]),
        ...((mask & 4) === 0 ? [7, 8, 9, 10] : [10, 9, 8, 7]),
      ]);
      // Each source index addresses its own input corner.
      assert.deepEqual(plan.sourceIndices.map((id: number) => input.flat()[id]), canonical);
      assert.deepEqual(plan.points, canonical);
      assert.deepEqual(plan.rings, [{ start: 0, count: 4 }, { start: 4, count: 3 }, { start: 7, count: 4 }]);
      assert.deepEqual(plan.triangles, normal.triangles);
      checkCoveredArea(plan, 58);
      plan.points[0]!.x = 999;
      plan.rings[0]!.start = 999;
      assert.deepEqual(rings, before);
    }
    assert.deepEqual(Region.triangulate({ outer: rings[0]!, holes: rings.slice(1) }), normal);
  });

  test("builds a winding-free face with upward normals, metric UVs and an open boundary", () => {
    const outer = [p(-2, -1), p(2, -1), p(2, 1), p(-2, 1)];
    const hole = [p(-0.5, -0.25), p(0.5, -0.25), p(0.5, 0.25), p(-0.5, 0.25)];
    const face = Region.buildFace({ outer, holes: [hole] });
    const x: number[] = face.positions;
    assert.equal(x.length, 24);
    assert.deepEqual(face.normals, Array.from({ length: 24 }, (_, i: number) => (i % 3 === 2 ? 1 : 0)));
    assert.deepEqual(face.uvs, Array.from({ length: 16 }, (_, i: number) => x[(i >> 1) * 3 + (i % 2)]));
    const indices: number[] = face.indices!;
    assert.equal(indices.length, 24);
    for (let t: number = 0; t < indices.length; t += 3) {
      const [a, b, c] = [3 * indices[t]!, 3 * indices[t + 1]!, 3 * indices[t + 2]!];
      assert.ok((x[b]! - x[a]!) * (x[c + 1]! - x[a + 1]!) - (x[b + 1]! - x[a + 1]!) * (x[c]! - x[a]!) > 0);
    }
    const topology = Geometry.inspectMeshTopology(face);
    assert.deepEqual([topology.watertight, topology.boundaryEdges, topology.degenerate], [false, 8, 0]);
    assert.deepEqual(Region.buildFace({ outer: [...outer].reverse(), holes: [[...hole].reverse()] }), face);
    assert.throws(() => Region.buildFace({ outer: [p(0, 0), p(4, 4), p(4, 0), p(0, 3)] }), /crosses itself/);
  });

  test("retains deterministic square triangulation after a large translation", () => {
    const translated = square(1e12, 1e12 + 1).reverse();
    const plan = Region.triangulate({ outer: translated });
    assert.equal(plan.area, 1);
    assert.deepEqual(plan.sourceIndices, [3, 2, 1, 0]);
    assert.deepEqual(plan.triangles, [3, 0, 1, 1, 2, 3]);
    checkCoveredArea(plan, 1);
  });

  test("triangulates a straight corner without emitting a zero-area triangle", () => {
    const region = Region.triangulate({
      outer: [p(1, 0), p(2, 0), p(2, 2), p(0, 2), p(0, 0)],
    });
    assert.equal(region.triangles.length, 9);
    checkCoveredArea(region, 4);
  });
});

describe("planar region admission", () => {
  test("distinguishes the first defective edge or insufficient ring", () => {
    for (const [outer, diagnostic] of [
      [[p(0, 0), p(1, 0)], "polygon outer ring needs at least three points"],
      [[p(0, 0), p(0, 0), p(1, 0), p(0, 1)], "polygon outer ring[0] repeats the point beside it"],
      [[p(0, 0), p(1, 0), p(2, 0)], "polygon outer ring encloses no area"],
      [[p(0, 0), p(3, 0), p(2, 0), p(2, 2)], "polygon outer ring[1] doubles back along its own edge"],
      [[p(0, 0), p(2, 2), p(2, 0), p(0, 3)], "polygon outer ring crosses itself between edge 0 and edge 2"],
    ] as const) assert.equal(Region.failure({ outer }), diagnostic);
    assert.throws(() => Region.triangulate({ outer: [p(0, 0), p(1, 0)] }, "section"), /section outer ring needs at least three points/);
  });

  test("accepts interior holes and refuses touching, outside and nested holes", () => {
    const outer = square(0, 4);
    assert.equal(Region.failure({ outer, holes: [square(1, 2)] }), null);
    assert.equal(Region.failure({ outer: square(1e8, 1e8 + 1) }), null);
    assert.equal(Region.failure({ outer, holes: [[p(0, 1), p(1, 1), p(1, 2)]] }),
      "polygon outer ring and polygon hole[0] touch or cross at edge 3 and edge 0");
    assert.equal(Region.failure({ outer, holes: [[p(5, 5), p(6, 5), p(6, 6)]] }),
      "polygon hole[0] must lie inside polygon outer ring");
    assert.equal(Region.failure({ outer, holes: [square(1, 3), [p(1.5, 1.5), p(2, 1.5), p(2, 2)]] }),
      "polygon hole[1] must lie outside polygon hole[0]");
  });

  test("requires positive extrusion depth and publishes finite geometry at valid depth", () => {
    const outer = square(0, 4);
    for (const depth of [-1, 0, -Infinity])
      assert.throws(() => Region.extrude({ outer, depth }), /polygon extrusion depth must be > 0/);
    const prism = Region.extrude({ outer, depth: 0.2 });
    assert.ok(prism.positions.length > 0 && prism.positions.every(Number.isFinite));
  });

  test("extrudes side UVs that run the outer perimeter in metres from an open seam", () => {
    const prism = Region.extrude({ outer: [p(0, 0), p(3, 0), p(3, 1), p(0, 1)], depth: 0.2 });
    const uvs: number[] = prism.uvs!;
    assert.equal(uvs.length, (prism.positions.length / 3) * 2);
    // The perimeter is 3 + 1 + 3 + 1 m; the side ring opens at vertex 8 and closes at vertex 23.
    assert.ok(Math.abs(Math.max(...uvs.filter((_: number, i: number): boolean => i % 2 === 0)) - 8) <= 1e-9);
    assert.ok(Math.abs(uvs[8 * 2]!) <= 1e-9 && Math.abs(uvs[23 * 2]! - 8) <= 1e-9);
  });
});

function p(x: number, y: number): IAutoMovieProfilePoint {
  return { x, y };
}

function square(low: number, high: number): IAutoMovieProfilePoint[] {
  return [p(low, low), p(high, low), p(high, high), p(low, high)];
}

function checkCoveredArea(plan: IAutoMovieRegionTriangulation, area: number): void {
  let sum = 0;
  for (let i = 0; i < plan.triangles.length; i += 3) {
    const a = plan.points[plan.triangles[i]!]!;
    const b = plan.points[plan.triangles[i + 1]!]!;
    const c = plan.points[plan.triangles[i + 2]!]!;
    const signed = ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
    assert.ok(signed > 0, "triangle has positive winding and area");
    sum += signed;
  }
  assert.ok(Math.abs(sum - area) <= 1e-12);
}
