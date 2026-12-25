import * as AutoMovieGeometryMeshRayQueryOperations from "../../operations/AutoMovieGeometryMeshRayQueryOperations";
import { nclose, ulps } from "@automovie/config";
import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieMesh,
  IAutoMovieMeshRayHit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

const mesh: IAutoMovieMesh = {
  positions: [0, 0, 1, 1, 0, 1, 0, 1, 1],
  indices: [0, 1, 2, 1, 0, 2],
  normals: null,
  uvs: null,
  skin: null,
};
const origin: number[] = [0.25, 0.25, 0];
const direction: number[] = [0, 0, 2];

test("keeps both coincident windings and each one's original corners", (): void => {
  const caster: IAutoMovieDetailedMeshRayCaster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh);
  const hits: IAutoMovieDetailedMeshRayHit[] = caster.allHits(origin, direction, 1, 1);
  assert.deepEqual(hits.map((hit) => [hit.triangle, hit.frontFacing]), [[0, false], [1, true]]);
  for (const [i, hit] of hits.entries()) {
    assert.ok(nclose(hit.distance, 1, ulps(1, 4)));
    const expected: number[] = i === 0 ? [0.5, 0.25, 0.25] : [0.25, 0.5, 0.25];
    hit.barycentric.forEach((weight: number, j: number): void => {
      assert.ok(nclose(weight, expected[j]!, ulps(1, 4)));
    });
  }
  hits[0]!.barycentric[0] = 17;
  hits[0]!.triangle = 99;
  const nearest = caster.nearestDetailed(origin, direction, Infinity);
  assert.equal(nearest?.triangle, 0);
  assert.ok(nearest && nclose(nearest.barycentric[0], 0.5, ulps(1, 4)));
  assert.equal(caster.nearestDetailed(origin, direction, Infinity, 0, {
    acceptTriangle: (_: number, front: boolean): boolean => front,
  })?.triangle, 1);
  assert.equal(caster.allHits(origin, direction, Infinity, 0, {
    excludedTriangles: new Set([0, 1]),
  }).length, 0);
  assert.equal(caster.allHits(origin, [1, 0, 0], Infinity).length, 0);
  const onFace: number[] = [0.25, 0.25, 1];
  const zeros = caster.allHits(onFace, direction, 0);
  assert.ok(Object.is(zeros[0]!.distance, -0));
  assert.ok(Object.is(zeros[1]!.distance, 0));
  const first: IAutoMovieDetailedMeshRayHit | null = caster.nearestDetailed(
    onFace, direction, 0,
  );
  assert.equal(first?.triangle, zeros[0]!.triangle);
  assert.ok(Object.is(first?.distance, zeros[0]!.distance));
  assert.ok(Object.is(caster.nearest(onFace, direction, 0), 0));
  assert.ok(Object.is(caster.nearestHit(onFace, direction, 0)?.distance, 0));
});

test("orders layered and edge hits like repeated exclusion on original and reflected meshes", (): void => {
  const positions: number[] = [3, 1, 2, 1, 5, 4].flatMap(
    (z: number): number[] => [0, 0, z, 1, 0, z, 0, 1, z, 1, 1, z, 0, 1, z, 1, 0, z],
  );
  const source: IAutoMovieMesh = { ...mesh, positions, indices: null };
  // Both triangles meet the diagonal. Reflecting z about 3 moves both z=1 layers beyond the far plane.
  for (const [caster, triangles] of [
    [AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(source), [2, 3, 6, 7, 4, 5, 0, 1, 10, 11]],
    [
      AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
        ...source,
        positions: positions.map((x: number, i: number): number => i % 3 === 2 ? 6 - x : x),
      }),
      [8, 9, 10, 11, 0, 1, 4, 5],
    ],
  ] as const) {
    const edge: number[] = [0.5, 0.5, 0];
    const excludedTriangles: Set<number> = new Set();
    const hits = caster.allHits(edge, direction, 4, 1);
    assert.deepEqual(hits.map((hit) => hit.triangle), triangles);
    for (const hit of hits) {
      const first: IAutoMovieMeshRayHit | null = caster.nearestHit(
        edge, direction, 4, 1, { excludedTriangles },
      );
      assert.equal(first?.triangle, hit.triangle);
      assert.ok(first && nclose(first.distance, hit.distance, ulps(1, 4)));
      excludedTriangles.add(hit.triangle);
    }
    assert.equal(caster.blocked(edge, direction, 4, 1, { excludedTriangles }), false);
  }
});

test("visits each candidate at most once and stops a visibility query at the first hit", (): void => {
  const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
    ...mesh,
    indices: Array.from({ length: 100 }, (): number[] => [0, 1, 2]).flat(),
  });
  const reads: Set<number> = new Set();
  function acceptTriangle(triangle: number): boolean {
    assert.ok(!reads.has(triangle));
    reads.add(triangle);
    return true;
  }
  assert.equal(caster.allHits(origin, direction, Infinity, 0, { acceptTriangle }).length, 100);
  assert.equal(reads.size, 100);
  reads.clear();
  assert.equal(caster.blocked(origin, direction, Infinity, 0, { acceptTriangle }), true);
  assert.equal(reads.size, 1);
  for (const ordinal of [-1, 1.5, 100])
    assert.throws(() => caster.allHits(origin, direction, 1, 0, {
      excludedTriangles: new Set([ordinal]),
    }), /original triangles/);
  assert.throws(() => caster.nearestDetailed(origin, direction, 1, 2), /minimum/);
  assert.throws(() => caster.allHits(origin, [0, 0, 0], 1), /direction/);
  assert.throws(() => caster.allHits([0, 0], direction, Infinity), /origin/);
  assert.throws(() => caster.allHits(origin, direction, Infinity, -1), /minimum/);
});
