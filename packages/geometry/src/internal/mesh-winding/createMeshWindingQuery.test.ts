import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createMeshWindingQuery } from "./createMeshWindingQuery";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });
const near = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) <= 1e-12, actual + " vs " + expected);

describe("createMeshWindingQuery", () => {
  test("gives one octant, 1/8 of the sphere, for the axis triangle seen from the origin", () => {
    const query = createMeshWindingQuery(mesh([1, 0, 0, 0, 1, 0, 0, 0, 1], null));
    near(query([0, 0, 0]).winding, 1 / 8);
  });

  test("winds once around points inside a closed cube, not at all outside, and minus once when reversed", () => {
    const query = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES));
    const inside = query([0.3, 0.6, 0.45]);
    near(inside.winding, 1);
    assert.deepEqual([inside.surface, inside.inside], [false, true]);
    const outside = query([2, -1, 0.5]);
    near(outside.winding, 0);
    assert.equal(outside.inside, false);
    const reversed = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES.map((_: number, at: number): number => CUBE_INDICES[at - 2 * (at % 3) + 2]!)));
    near(reversed([0.5, 0.5, 0.5]).winding, -1);
    assert.equal(reversed([0.5, 0.5, 0.5]).inside, true);
  });

  test("reports a point on a face as surface, never inside", () => {
    const result = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES))([0.5, 0.25, 0]);
    assert.deepEqual([result.surface, result.inside], [true, false]);
  });

  test("tells a face from the space beside it at any size", () => {
    for (const size of [1e-6, 1, 1e6]) {
      const query = createMeshWindingQuery(mesh(CUBE.map((value) => value * size), CUBE_INDICES));
      const at = (z: number) => query([0.3 * size, 0.2 * size, z * size]);
      assert.deepEqual([at(0).surface, at(0).inside], [true, false], `${size}`);
      assert.deepEqual([at(1e-12).surface, at(1e-12).inside], [false, true], `${size} within`);
      assert.deepEqual([at(-1e-12).surface, at(-1e-12).inside], [false, false], `${size} without`);
    }
  });

  test("drops zero-area triangles without changing the winding", () => {
    const query = createMeshWindingQuery(mesh(CUBE, [...CUBE_INDICES, 0, 1, 1]));
    near(query([0.5, 0.5, 0.5]).winding, 1);
  });

  test("reads an open cube by the solid angle its faces still cover, and sums overlapping components", () => {
    // Five faces of six hold the centre at 5/6; past the missing top face the
    // remaining five subtend 1/6 of the sphere.
    const open = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES.filter((_: number, at: number): boolean => Math.floor(at / 6) !== 3)));
    const held = open([0.5, 0.5, 0.5]);
    near(held.winding, 5 / 6);
    assert.equal(held.inside, true);
    const above = open([0.5, 1.5, 0.5]);
    near(Math.abs(above.winding), 1 / 6);
    assert.equal(above.inside, false);
    // A second cube shifted half a unit along x overlaps the first.
    const pair = createMeshWindingQuery(mesh(
      [...CUBE, ...CUBE.map((value: number, at: number): number => at % 3 === 0 ? value + 0.5 : value)],
      [...CUBE_INDICES, ...CUBE_INDICES.map((index: number): number => index + 8)],
    ));
    assert.deepEqual(
      [pair([0.75, 0.5, 0.5]).winding, pair([0.25, 0.5, 0.5]).winding, pair([2, 0.5, 0.5]).winding]
        .map((w: number): number => Math.round(w * 1e9) / 1e9),
      [2, 1, 0],
    );
  });

  test("signs an open triangle by its orientation and gives a far point exactly zero", () => {
    // The triangle winds counter-clockwise about +z, so a point above it sees its back.
    const open = createMeshWindingQuery(mesh([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]));
    const above = open([0.2, 0.2, 1]);
    assert.ok(above.winding < 0 && above.winding > -0.5, `${above.winding}`);
    assert.deepEqual([above.surface, above.inside], [false, false]);
    assert.deepStrictEqual(open([0.2, 0.2, 1e200]), { winding: 0, surface: false, inside: false });
  });

  test("refuses an empty mesh and a point without three coordinates", () => {
    assert.throws(() => createMeshWindingQuery(mesh(CUBE, [])), /at least one triangle/);
    assert.throws(() => createMeshWindingQuery(mesh(CUBE, CUBE_INDICES))([0, 0]), /XYZ coordinates/);
  });

  test("matches brute-force winding on a high-triangle closed and open sphere via the shared FWN BVH", () => {
    // Subdivide an octahedron twice -> 128 triangles (> EXACT_TRIANGLE_LIMIT).
    const verts: number[] = [
      1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1,
    ];
    let tris: number[] = [
      0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4,
      2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5,
    ];
    for (let level: number = 0; level < 2; ++level) {
      const midCache: Map<string, number> = new Map();
      const midpoint = (a: number, b: number): number => {
        const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
        const hit: number | undefined = midCache.get(key);
        if (hit !== undefined) return hit;
        const mx: number = 0.5 * (verts[3 * a]! + verts[3 * b]!);
        const my: number = 0.5 * (verts[3 * a + 1]! + verts[3 * b + 1]!);
        const mz: number = 0.5 * (verts[3 * a + 2]! + verts[3 * b + 2]!);
        const len: number = Math.sqrt(mx * mx + my * my + mz * mz);
        const id: number = verts.length / 3;
        verts.push(mx / len, my / len, mz / len);
        midCache.set(key, id);
        return id;
      };
      const next: number[] = [];
      for (let t: number = 0; t < tris.length; t += 3) {
        const a: number = tris[t]!;
        const b: number = tris[t + 1]!;
        const c: number = tris[t + 2]!;
        const ab: number = midpoint(a, b);
        const bc: number = midpoint(b, c);
        const ca: number = midpoint(c, a);
        next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      }
      tris = next;
    }

    const closedQuery = createMeshWindingQuery(mesh(verts, tris));
    const inside = closedQuery([0.1, -0.2, 0.15]);
    near(inside.winding, 1);
    assert.deepEqual([inside.surface, inside.inside], [false, true]);
    // Inside AABB but outside the sphere still gives exact 0 on closed meshes.
    const cornerOutside = closedQuery([0.9, 0.9, 0.9]);
    near(cornerOutside.winding, 0);
    assert.deepEqual([cornerOutside.surface, cornerOutside.inside], [false, false]);
    // Overlapping closed high-triangle shells give exact integer winding 2, 1, 0.
    const shiftedVerts: number[] = [
      ...verts,
      ...verts.map((v: number, idx: number): number => (idx % 3 === 0 ? v + 0.5 : v)),
    ];
    const vertCount: number = verts.length / 3;
    const shiftedTris: number[] = [
      ...tris,
      ...tris.map((t: number): number => t + vertCount),
    ];
    const overlapQuery = createMeshWindingQuery(mesh(shiftedVerts, shiftedTris));
    near(overlapQuery([0.25, 0, 0]).winding, 2);
    near(overlapQuery([-0.75, 0, 0]).winding, 1);
    near(overlapQuery([1.25, 0, 0]).winding, 1);
    near(overlapQuery([0.25, 0.95, 0.95]).winding, 0);
    // Outside closed AABB short-circuits directly to exact 0.
    assert.deepStrictEqual(closedQuery([5, 5, 5]), { winding: 0, surface: false, inside: false });
    // Point on a vertex/face is detected as surface via BVH surface check.
    const onVert = closedQuery([1, 0, 0]);
    assert.deepEqual([onVert.surface, onVert.inside], [true, false]);

    // Open upper hemisphere (64 triangles) has winding 0.5 at the origin.
    const hemiTris: number[] = [];
    for (let t: number = 0; t < tris.length; t += 3) {
      const a: number = tris[t]!;
      const b: number = tris[t + 1]!;
      const c: number = tris[t + 2]!;
      if (verts[3 * a + 2]! + verts[3 * b + 2]! + verts[3 * c + 2]! > 0) {
        hemiTris.push(a, b, c);
      }
    }
    const openQuery = createMeshWindingQuery(mesh(verts, hemiTris));
    const origin = openQuery([0, 0, 0]);
    assert.ok(Math.abs(origin.winding - 0.5) < 2e-3, `${origin.winding}`);
    const farOutside = openQuery([0, 0, -5]);
    assert.ok(farOutside.winding > 0 && farOutside.winding < 0.05, `${farOutside.winding}`);
    assert.equal(farOutside.inside, false);
  });

  test("does not falsely treat a sub-micrometre open mesh as closed", () => {
    const s: number = 1e-8;
    const openTiny = createMeshWindingQuery(mesh([0, 0, 0, s, 0, 0, 0, s, 0], [0, 1, 2]));
    // Point outside the tiny triangle's AABB still sees its non-zero solid angle.
    const above = openTiny([0.2 * s, 0.2 * s, s]);
    assert.ok(above.winding < -0.01 && above.winding > -0.5, `${above.winding}`);
    assert.deepEqual([above.surface, above.inside], [false, false]);
  });

  test("certifies 2D orientation signs on +X-parallel faces with 1-ULP YZ offset", () => {
    // At q = (0, 0, 0), face ABC is parallel to +X at y = z + 2^-52 (strictly
    // positive Y, Z); uncertified binary64 edge determinants round to 0, 0, -u
    // and would falsely count a crossing. Three disjoint cubes raise triangle
    // count to 40 (> EXACT_TRIANGLE_LIMIT) with q inside the combined AABB.
    const u: number = Number.EPSILON;
    const positions: number[] = [
      1, 17 / 16 + u, 17 / 16,
      2, 5 / 4 + u, 5 / 4,
      1, 13 / 8 + u, 13 / 8,
      1, -1, -2,
    ];
    const indices: number[] = [
      0, 1, 2,
      0, 3, 1,
      1, 3, 2,
      2, 3, 0,
    ];
    for (const shiftX of [-10, -8, -6]) {
      const base: number = positions.length / 3;
      for (let at: number = 0; at < CUBE.length; at += 3) {
        positions.push(CUBE[at]! + shiftX, CUBE[at + 1]!, CUBE[at + 2]!);
      }
      for (const index of CUBE_INDICES) indices.push(base + index);
    }
    const query = createMeshWindingQuery(mesh(positions, indices));
    const exterior = query([0, 0, 0]);
    near(exterior.winding, 0);
    assert.deepEqual([exterior.surface, exterior.inside], [false, false]);
    const insideTet = query([1.25, 0.734375, 0.484375]);
    near(insideTet.winding, 1);
    assert.deepEqual([insideTet.surface, insideTet.inside], [false, true]);
    const insideCube = query([-9.5, 0.5, 0.5]);
    near(insideCube.winding, 1);
    assert.deepEqual([insideCube.surface, insideCube.inside], [false, true]);
  });
});
