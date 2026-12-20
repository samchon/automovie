import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDetailedMeshRayCaster, IAutoMovieDetailedMeshRayHit, IAutoMovieMesh, IAutoMovieMeshRayCaster, IAutoMovieMeshRayHit } from "@automovie/interface";

import { createMeshRayCaster } from "./createMeshRayCaster";
import { createMeshRayRefitter } from "./createMeshRayRefitter";

// A unit-wide strip of 12 quads along x in z = 0, split on the (x + 0.5, 0)
// to (x, 1) diagonal. Triangle 24 repeats triangle 0 for an ordinal tie.
const COLUMNS: number = 12;
const INDICES: number[] = [
  ...Array.from({ length: COLUMNS }, (_: unknown, i: number): number[] => [
    2 * i, 2 * i + 2, 2 * i + 1,
    2 * i + 2, 2 * i + 3, 2 * i + 1,
  ]).flat(),
  0, 2, 1,
];

// Fold the strip about x = 3 by `angle`; the far half rises toward +z and
// passes over the near half once the angle exceeds a right angle.
function folded(angle: number): number[] {
  const positions: number[] = [];
  for (let i: number = 0; i <= COLUMNS; ++i) {
    const x: number = 0.5 * i;
    const reach: number = Math.max(0, x - 3);
    const fx: number = x <= 3 ? x : 3 + reach * Math.cos(angle);
    const fz: number = x <= 3 ? 0 : reach * Math.sin(angle);
    positions.push(fx, 0, fz, fx, 1, fz);
  }
  return positions;
}

function meshOf(positions: number[]): IAutoMovieMesh {
  return { positions, indices: INDICES, normals: null, uvs: null, skin: null };
}

function sameHit(a: IAutoMovieMeshRayHit | null, b: IAutoMovieMeshRayHit | null): boolean {
  if (a === null || b === null) return a === b;
  return a.distance === b.distance && a.triangle === b.triangle;
}

const ANGLES: number[] = [0, 0.3, 0.9, Math.PI / 2, 2.5, Math.PI, 3.6];

describe("createMeshRayRefitter", (): void => {
  test("snapshots only the referenced vertices of a sparse selection", (): void => {
    const positions: number[] = folded(0);
    const indices: number[] = [22, 24, 23, 24, 25, 23];
    const refit = createMeshRayRefitter({ ...meshOf(positions), indices });
    const selected: number[] = new Proxy(positions, {
      get(target: number[], key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) assert.ok(Number(key) >= 66);
        return Reflect.get(target, key);
      },
    });
    const reader: IAutoMovieDetailedMeshRayCaster = refit(selected);
    assert.equal(reader.nearestHit([5.875, 0.75, 1], [0, 0, -1], Infinity)?.triangle, 1);
  });

  test("reads each shared coordinate once and isolates interleaved pose snapshots", (): void => {
    const positions: number[] = folded(0);
    const used: number = positions.length;
    positions.push(9, 9, 9);
    const indices: number[] = INDICES.slice();
    const refit = createMeshRayRefitter({ ...meshOf(positions), indices });
    let reads: number = 0;
    const input: number[] = new Proxy(positions, {
      get(target: number[], key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const flat: IAutoMovieDetailedMeshRayCaster = refit(input);
    assert.equal(reads, used);
    indices.fill(0);
    const raised: number[] = folded(2.5);
    positions.splice(0, used, ...raised);
    const bent: IAutoMovieDetailedMeshRayCaster = refit(input);
    positions.fill(0);
    const origin: number[] = [1.125, 0.25, 5];
    const down: number[] = [0, 0, -1];
    for (const [reader, pose] of [[bent, raised], [flat, folded(0)], [bent, raised]] as const) {
      const fresh: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(pose));
      const expected: IAutoMovieDetailedMeshRayHit[] = fresh.allHits(origin, down, Infinity);
      const hits: IAutoMovieDetailedMeshRayHit[] = reader.allHits(origin, down, Infinity);
      assert.equal(hits.length, reader === flat ? 1 : 2);
      assert.equal(hits.length, expected.length);
      hits.forEach((hit: IAutoMovieDetailedMeshRayHit, i: number): void => {
        const other: IAutoMovieDetailedMeshRayHit = expected[i]!;
        assert.equal(hit.triangle, other.triangle);
        assert.equal(hit.frontFacing, other.frontFacing);
        assert.ok(Object.is(hit.distance, other.distance));
        hit.barycentric.forEach((w: number, k: number): void => {
          assert.ok(Object.is(w, other.barycentric[k]));
        });
      });
    }
    assert.equal(reads, 2 * used);
  });

  test("refitted rays equal fresh rays through a folding sequence", (): void => {
    const refit = createMeshRayRefitter(meshOf(folded(0)));
    for (const angle of ANGLES) {
      const positions: number[] = folded(angle);
      const fresh: IAutoMovieMeshRayCaster = createMeshRayCaster(meshOf(positions));
      const moved: IAutoMovieMeshRayCaster = refit(positions);
      const rays: [number[], number[]][] = [];
      // Down rays on a quarter grid hit vertices, shared edges and diagonals exactly.
      for (let i: number = 0; i <= 4 * COLUMNS; ++i)
        for (let j: number = 0; j <= 4; ++j) rays.push([[0.25 * i, 0.25 * j, 5], [0, 0, -1]]);
      // Level rays cross the raised half; z = 0 runs inside the flat half.
      for (const z of [0, 0.5, 1, 1.5, 2.5])
        for (const y of [0, 0.5, 1]) rays.push([[-1, y, z], [1, 0, 0]], [[8, y, z], [-1, 0, 0]]);
      for (const [origin, direction] of rays) {
        const label: string = `angle ${angle}, ray ${origin.join(",")} -> ${direction.join(",")}`;
        assert.ok(
          sameHit(moved.nearestHit(origin, direction, Infinity), fresh.nearestHit(origin, direction, Infinity)),
          label,
        );
        assert.equal(moved.nearest(origin, direction, 4.5, 0.5), fresh.nearest(origin, direction, 4.5, 0.5), label);
        assert.equal(moved.blocked(origin, direction, 4.5), fresh.blocked(origin, direction, 4.5), label);
        const excluded: ReadonlySet<number> = new Set([0, 13]);
        assert.ok(
          sameHit(
            moved.nearestHit(origin, direction, Infinity, 0, { excludedTriangles: excluded }),
            fresh.nearestHit(origin, direction, Infinity, 0, { excludedTriangles: excluded }),
          ),
          `${label}, excluding 0 and 13`,
        );
      }
    }
  });

  test("the flat half keeps its hits while the far half folds below a right angle", (): void => {
    const refit = createMeshRayRefitter(meshOf(folded(0)));
    for (const angle of [0, 0.3, 0.9, Math.PI / 2]) {
      const ray: IAutoMovieMeshRayCaster = refit(folded(angle));
      // (1.1, 0.2) lies inside triangle 4, the lower half of quad 2.
      assert.deepEqual(ray.nearestHit([1.1, 0.2, 2], [0, 0, -1], Infinity), { distance: 2, triangle: 4 });
      // Triangle 24 repeats triangle 0, so the tie reports 0 unless 0 is excluded.
      assert.deepEqual(ray.nearestHit([0.1, 0.1, 2], [0, 0, -1], Infinity), { distance: 2, triangle: 0 });
      assert.deepEqual(
        ray.nearestHit([0.1, 0.1, 2], [0, 0, -1], Infinity, 0, { excludedTriangles: new Set([0]) }),
        { distance: 2, triangle: 24 },
      );
    }
  });

  test("a level ray meets the raised half at its folded station", (): void => {
    const ray: IAutoMovieMeshRayCaster = createMeshRayRefitter(meshOf(folded(0)))(folded(Math.PI / 2));
    // At a right angle the far half stands in the plane x = 3.
    const hit: IAutoMovieMeshRayHit | null = ray.nearestHit([-1, 0.25, 1.1], [1, 0, 0], Infinity);
    assert.ok(hit !== null && Math.abs(hit.distance - 4) < 1e-12, JSON.stringify(hit));
  });

  test("refuses another vertex count and malformed initial geometry", (): void => {
    const refit = createMeshRayRefitter(meshOf(folded(0)));
    assert.throws((): unknown => refit(folded(0).slice(3)), /vertex count of its initial mesh/);
    assert.throws(
      (): unknown => createMeshRayRefitter({ positions: [0, 0], indices: null, normals: null, uvs: null, skin: null }),
      /whole xyz triples/,
    );
    assert.throws(
      (): unknown => createMeshRayRefitter({ positions: [0, 0, 0], indices: [0, 0, 1], normals: null, uvs: null, skin: null }),
    );
  });

  test("overflowing triangle arithmetic fails as the fresh caster fails", (): void => {
    const initial: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const huge: number[] = [-1e308, -1e308, 0, 1e308, -1e308, 0, -1e308, 1e308, 0];
    const mesh: IAutoMovieMesh = { positions: huge, indices: [0, 1, 2], normals: null, uvs: null, skin: null };
    const fresh = (): unknown => createMeshRayCaster(mesh).nearest([0, 0, 1], [0.6, 0.8, -1], Infinity);
    const refitted = (): unknown =>
      createMeshRayRefitter({ ...mesh, positions: initial })(huge).nearest([0, 0, 1], [0.6, 0.8, -1], Infinity);
    let expected: string = "";
    try {
      fresh();
    } catch (error) {
      expected = (error as Error).message;
    }
    assert.notEqual(expected, "");
    assert.throws(refitted, (error: unknown): boolean => error instanceof Error && error.message === expected);
  });
});
