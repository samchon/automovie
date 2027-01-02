import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import * as angles from "../binary64/binary64Operations/atan2Binary64";
import { createSignedMeshQuery } from "../mesh-signed-query/createSignedMeshQuery";
import { countArrayElements } from "../test/countArrayElements";
import { createMeshWindingQuery } from "./createMeshWindingQuery";
import { createWindingVertexTable } from "./createWindingVertexTable";

vi.mock("../binary64/binary64Operations/atan2Binary64", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../binary64/binary64Operations/atan2Binary64")>();
  return { ...actual, atan2Binary64: vi.fn(actual.atan2Binary64) };
});

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });
const near = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) <= 1e-12, actual + " vs " + expected);

describe("createMeshWindingQuery", () => {
  test("remote open sheets around the query need no direct solid angles for classification", () => {
    const atan = vi.mocked(angles.atan2Binary64);
    for (const count of [8, 16, 64])
      for (const shift of [0, 2 ** 34])
        for (const reversed of [false, true]) {
          const points: number[] = [];
          for (let i = 0; i < count; ++i) {
            const x = shift + (i % 2 ? 128 : -128);
            const side = reversed ? -1 : 1;
            points.push(x, 0, 0, x, side, 0, x, 0, 1);
          }
          const source = mesh(points, null);
          const classify = createMeshWindingQuery(source, true);
          const read = createMeshWindingQuery(source);
          const middle = [shift, 0.25 * (reversed ? -1 : 1), 0.25];
          atan.mockClear();
          const reference = read(middle);
          if (count <= 32) assert.equal(atan.mock.calls.length, count);
          assert.equal(reference.inside, false);
          atan.mockClear();
          assert.deepEqual(classify(middle).inside, reference.inside);
          assert.equal(atan.mock.calls.length, 0);
          for (const x of [128, 127.999, 128.001, 0]) {
            const point = [shift + x, middle[1]!, middle[2]!];
            const full = read(point);
            const answer = classify(point);
            assert.equal(answer.surface, full.surface);
            assert.equal(answer.inside, full.inside);
          }
        }
  });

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
    assert.equal(inside.winding, 1);
    assert.deepEqual([inside.surface, inside.inside], [false, true]);
    // Inside AABB but outside the sphere still gives exact integer 0 on closed meshes.
    const cornerOutside = closedQuery([0.9, 0.9, 0.9]);
    assert.equal(cornerOutside.winding, 0);
    assert.deepEqual([cornerOutside.surface, cornerOutside.inside], [false, false]);
    // Reversed closed high-triangle shell gives exact -1.
    const reversedTris: number[] = tris.map(
      (_: number, at: number): number => tris[at - 2 * (at % 3) + 2]!,
    );
    const reversedQuery = createMeshWindingQuery(mesh(verts, reversedTris));
    assert.equal(reversedQuery([0.1, -0.2, 0.15]).winding, -1);
    assert.equal(reversedQuery([0.1, -0.2, 0.15]).inside, true);
    // Overlapping closed high-triangle shells give exact integer winding 2, 1, 0, and cancellation = 0.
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
    assert.equal(overlapQuery([0.25, 0, 0]).winding, 2);
    assert.equal(overlapQuery([-0.75, 0, 0]).winding, 1);
    assert.equal(overlapQuery([1.25, 0, 0]).winding, 1);
    assert.equal(overlapQuery([0.25, 0.95, 0.95]).winding, 0);
    const cancelledQuery = createMeshWindingQuery(
      mesh(
        [...verts, ...verts],
        [...tris, ...reversedTris.map((t: number): number => t + vertCount)],
      ),
    );
    assert.equal(cancelledQuery([0.1, -0.2, 0.15]).winding, 0);
    assert.equal(cancelledQuery([0.1, -0.2, 0.15]).inside, false);
    // Outside closed AABB short-circuits directly to exact 0.
    assert.deepStrictEqual(closedQuery([5, 5, 5]), { winding: 0, surface: false, inside: false });
    // Point on a vertex/face is detected as surface via BVH surface check.
    const onVert = closedQuery([1, 0, 0]);
    assert.deepEqual([onVert.surface, onVert.inside], [true, false]);

    // Independent normalized Van Oosterom-Strackee brute-force sum for open meshes.
    const bruteForceWinding = (
      p: readonly number[],
      idx: readonly number[],
      q: readonly [number, number, number],
    ): number => {
      let omega: number = 0;
      for (let t: number = 0; t < idx.length; t += 3) {
        const ia: number = 3 * idx[t]!;
        const ib: number = 3 * idx[t + 1]!;
        const ic: number = 3 * idx[t + 2]!;
        const norm = (k: number): [number, number, number] => {
          const dx: number = p[k]! - q[0];
          const dy: number = p[k + 1]! - q[1];
          const dz: number = p[k + 2]! - q[2];
          const d: number = Math.hypot(dx, dy, dz);
          return [dx / d, dy / d, dz / d];
        };
        const [ux, uy, uz] = norm(ia);
        const [vx, vy, vz] = norm(ib);
        const [wx, wy, wz] = norm(ic);
        const det: number =
          ux * (vy * wz - vz * wy) +
          uy * (vz * wx - vx * wz) +
          uz * (vx * wy - vy * wx);
        const den: number =
          1 +
          (ux * vx + uy * vy + uz * vz) +
          (ux * wx + uy * wy + uz * wz) +
          (vx * wx + vy * wy + vz * wz);
        omega += 2 * Math.atan2(det, den);
      }
      return omega / (4 * Math.PI);
    };

    // Open upper hemisphere (64 triangles) matches independent brute-force sum at origin and far outside.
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
    for (const probe of [[0, 0, 0], [0.2, -0.1, 0.3], [0, 0, -5]] as const) {
      const got = openQuery(probe);
      const ref: number = bruteForceWinding(verts, hemiTris, probe);
      assert.ok(Math.abs(got.winding - ref) < 2e-3, `${probe}: ${got.winding} vs ${ref}`);
      assert.equal(got.surface, false);
    }
  });

  test("preserves exact power-of-two scale invariance and avoids overflow on small meshes at s = 2^350", () => {
    // Open triangle [(1,0,0), (0,1,0), (1,0,1)] at origin subtends half an octant (winding 1/16).
    // Five copies total 5/16 (< 0.5 -> outside); unscaled binary64 overflows triple/denom to +Inf
    // at s = 2^350 and erroneously gives 5/8 (false inside = true).
    const baseTri: readonly number[] = [1, 0, 0, 0, 1, 0, 1, 0, 1];
    const fiveCopies = (scale: number, reverse: boolean = false) => {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let k: number = 0; k < 5; ++k) {
        for (const c of baseTri) positions.push(c * scale);
        indices.push(3 * k, reverse ? 3 * k + 2 : 3 * k + 1, reverse ? 3 * k + 1 : 3 * k + 2);
      }
      return mesh(positions, indices);
    };
    for (const scale of [2 ** -350, 1, 2 ** 350]) {
      const fwd = createMeshWindingQuery(fiveCopies(scale))([0, 0, 0]);
      assert.ok(Number.isFinite(fwd.winding));
      near(fwd.winding, 5 / 16);
      assert.deepEqual([fwd.surface, fwd.inside], [false, false]);
      const rev = createMeshWindingQuery(fiveCopies(scale, true))([0, 0, 0]);
      near(rev.winding, -5 / 16);
      assert.deepEqual([rev.surface, rev.inside], [false, false]);
    }
  });

  test("matches across the 32 vs 33 kept-face boundary, signed-zero seams, mixed-X 3D faces, and extreme dyadic scales", () => {
    // Build a closed cube plus extra cubes to straddle 32 vs 33 kept triangles, with signed-zero seam copies.
    const addCubes = (count: number, scale: number = 1, degenerates: number = 0) => {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let c: number = 0; c < count; ++c) {
        const base: number = positions.length / 3;
        const shift: number = c * 3 * scale;
        for (let at: number = 0; at < CUBE.length; at += 3) {
          const x: number = CUBE[at]! * scale + shift;
          const y: number = CUBE[at + 1]! * scale;
          const z: number = CUBE[at + 2]! * scale;
          positions.push(x === 0 && c === 0 ? -0 : x, y, z);
        }
        for (const idx of CUBE_INDICES) indices.push(base + idx);
      }
      for (let d: number = 0; d < degenerates; ++d) indices.push(0, 1, 1);
      return mesh(positions, indices);
    };
    // 2 cubes = 24 tris (<= 32 exact branch); 3 cubes = 36 tris (> 32 BVH closedWinding branch).
    // Adding 10 degenerate triangles to 2 cubes still keeps 24 <= 32.
    const q24 = createMeshWindingQuery(addCubes(2, 1, 10));
    const q36 = createMeshWindingQuery(addCubes(3, 1, 0));
    for (const [p, expected] of [
      [[0.5, 0.5, 0.5], 1],
      [[3.5, 0.5, 0.5], 1],
      [[1.5, 0.5, 0.5], 0],
    ] as const) {
      near(q24(p).winding, expected);
      assert.equal(q36(p).winding, expected);
      assert.equal(q36(p).inside, expected === 1);
    }

    // Dyadic tetrahedron with mixed-X faces straddling px, scaled by 2^+-210 (exercises exact 3D BigInt fallback)
    // and 2^+-340 (exercises exact 2D BigInt fallback), plus 3 unit cubes so keptTris = 40 > 32.
    const tetVerts = (s: number): number[] => [
      // Tetrahedron covering x in [-s, +s], with slanted mixed-X faces meeting along YZ diagonal y = z.
      -s, 0, 0,
      s, 0, 0,
      0, s, s,
      0, -s, s,
    ];
    const tetTris: readonly number[] = [
      0, 3, 2,
      1, 2, 3,
      0, 2, 1,
      0, 1, 3,
    ];
    for (const s of [1, 2 ** 210, 2 ** -210, 2 ** 340, 2 ** -340]) {
      const positions: number[] = [...tetVerts(s)];
      const indices: number[] = [...tetTris];
      for (const offset of [-10, -8, -6]) {
        const base: number = positions.length / 3;
        for (let at: number = 0; at < CUBE.length; at += 3) {
          positions.push(
            (CUBE[at]! + offset) * s,
            CUBE[at + 1]! * s,
            CUBE[at + 2]! * s,
          );
        }
        for (const idx of CUBE_INDICES) indices.push(base + idx);
      }
      const q = createMeshWindingQuery(mesh(positions, indices));
      // Interior point (0, 0, 0.25*s) straddles the mixed-X faces (minX = -s <= 0 < s = maxX)
      // and lies directly on the shared YZ symmetry plane y = 0.
      const inside = q([0, 0, 0.25 * s]);
      assert.equal(inside.winding, 1, `scale ${s}`);
      assert.deepEqual([inside.surface, inside.inside], [false, true]);
      // Exterior point inside combined AABB on exact YZ tie line y = 0, z = 0.5*s, x = 0.75*s (outside tet since x + z > s).
      const outside = q([0.75 * s, 0, 0.5 * s]);
      assert.equal(outside.winding, 0, `scale ${s}`);
      assert.deepEqual([outside.surface, outside.inside], [false, false]);
    }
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

  test("rejects hash table capacities past 2^30 before allocation and mixes dyadic high bits within 8V probes", () => {
    assert.equal(createWindingVertexTable.checkedCapacity(0), 16);
    assert.equal(createWindingVertexTable.checkedCapacity(0x40000000), 0x40000000);
    assert.throws(() => createWindingVertexTable.checkedCapacity(0x40000001), RangeError);
    assert.throws(() => createWindingVertexTable.checkedCapacity(2 ** 31), RangeError);

    // 256 disjoint triangles at x = 1 + k / 256, yz = (0,0), (1,0), (0,1) -> 768 distinct vertices.
    // All binary64 low words are 0 and high words step by 4096; avalanche mixing keeps probes <= 8V.
    const count: number = 256;
    const positions: number[] = [];
    const indices: number[] = [];
    const table = createWindingVertexTable(count * 4, count * 3);
    for (let k: number = 0; k < count; ++k) {
      const x: number = 1 + k / 256;
      const base: number = k * 3;
      positions.push(x, 0, 0, x, 1, 0, x, 0, 1);
      indices.push(base, base + 1, base + 2);
      table.intern(x, 0, 0);
      table.intern(x, 1, 0);
      table.intern(x, 0, 1);
    }
    assert.equal(table.count, 768);
    assert.ok(table.probes <= 8 * 768, `expected <= ${8 * 768} probes, got ${table.probes}`);

    // Verify full winding query matches direct per-triangle solid angle on this 256-triangle mesh.
    const query = createMeshWindingQuery(mesh(positions, indices));
    const probe: readonly number[] = [0.5, 0.25, 0.25];
    let brute: number = 0;
    for (let k: number = 0; k < count; ++k) {
      const x: number = 1 + k / 256;
      brute += createMeshWindingQuery(mesh([x, 0, 0, x, 1, 0, x, 0, 1], [0, 1, 2]))(probe).winding;
    }
    const actual = query(probe);
    assert.ok(Math.abs(actual.winding - brute) < 1e-6, `${actual.winding} vs ${brute}`);
  });
});

test("boundary classification keeps the answers of open and closed shells on either side of the direct limit", () => {
  for (const count of [1, 3, 6]) for (const open of [true, false]) {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i < count; ++i) {
      positions.push(...CUBE.map((v, k) => k % 3 === 0 ? v + 3 * i : v));
      indices.push(...CUBE_INDICES.slice(open ? 6 : 0).map((v) => v + 8 * i));
    }
    const shell = mesh(positions, indices);
    const classify = createMeshWindingQuery(shell, true);
    const read = createMeshWindingQuery(shell);
    for (const point of [[0, 0, 0], [0.5, 0.5, 0.5], [1, 0.4, 0.7], [1.5, 0, 1], [3 * count, 0, 0]]) {
      const answer = classify(point);
      const full = read(point);
      assert.equal(answer.inside, full.inside);
      assert.equal(answer.surface, full.surface);
      if (full.surface) assert.equal("winding" in answer, false);
    }
    assert.equal(classify([1, 0.4, 0.7]).surface, true);
    assert.equal(classify([0.5, 0.5, 0.5]).inside, true);
  }
});

test("skips eager FWN multipole construction on closed shells while preserving surface and interior winding", () => {
  // 128-triangle closed subdivided octahedron (> EXACT_TRIANGLE_LIMIT = 32).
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
  const sphere = mesh(verts, tris);
  let query!: ReturnType<typeof createMeshWindingQuery>;
  const closedElements: number = countArrayElements(() => {
    query = createMeshWindingQuery(sphere);
  });
  const classifyElements: number = countArrayElements(() => {
    createMeshWindingQuery(sphere, true);
  });
  // Full closed query should not eagerly allocate FWN multipole/local-position buffers.
  assert.ok(
    closedElements <= classifyElements + 256,
    `expected closed query allocation <= ${classifyElements + 256}, got ${closedElements} (classify=${classifyElements})`,
  );
  // Non-surface interior/exterior queries stay exact without building FWN.
  assert.equal(query([0.1, -0.2, 0.15]).winding, 1);
  assert.equal(query([0.9, 0.9, 0.9]).winding, 0);
  // Surface query lazily builds FWN and reports accurate surface winding.
  const onVert = query([1, 0, 0]);
  assert.deepEqual([onVert.surface, onVert.inside], [true, false]);
  assert.ok(Number.isFinite(onVert.winding) && onVert.winding > 0.1 && onVert.winding < 0.9);
});

test("Check lazy winding and reusable triangle work through degenerate and tied inputs", () => {
  // Build N=1 (128-tri) and 2N=2 (256-tri) closed subdivided octahedra, plus open,
  // degenerate-padded, split-seam, and reordered equivalents.
  const buildOctaSphere = (shiftX: number): { readonly positions: number[]; readonly indices: number[] } => {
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
    const shifted: number[] = verts.map((v: number, idx: number): number =>
      idx % 3 === 0 ? v + shiftX : v,
    );
    return { positions: shifted, indices: tris };
  };

  const buildCluster = (shells: number, shiftX: number = 0) => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let s: number = 0; s < shells; ++s) {
      const base: number = positions.length / 3;
      const sphere = buildOctaSphere(shiftX + s * 4);
      positions.push(...sphere.positions);
      for (const idx of sphere.indices) indices.push(base + idx);
    }
    return { positions, indices };
  };

  // Startup failure check on empty mesh.
  assert.throws(() => createMeshWindingQuery(mesh([], [])), /at least one triangle/);

  // 1. N and 2N lazy FWN preparation, zero wasted optional work, and post-edit isolation.
  const closedSetupCounts: number[] = [];
  for (const shells of [1, 2]) {
    const raw = buildCluster(shells);
    const closedShell = mesh([...raw.positions], [...raw.indices]);
    const openShell = mesh([...raw.positions], raw.indices.slice(3));

    let closedQuery!: ReturnType<typeof createMeshWindingQuery>;
    let classifyQuery!: (point: readonly number[]) => {
      readonly surface: boolean;
      readonly inside: boolean;
    };
    const closedSetup: number = countArrayElements(() => {
      closedQuery = createMeshWindingQuery(closedShell);
    });
    const classifySetup: number = countArrayElements(() => {
      classifyQuery = createMeshWindingQuery(closedShell, true);
    });
    const openSetup: number = countArrayElements(() => {
      createMeshWindingQuery(openShell);
    });
    closedSetupCounts.push(closedSetup);

    // Closed full query and classify share identical setup allocations (no eager FWN, no keptIndices).
    assert.equal(closedSetup, classifySetup);
    // Open shell eagerly builds FWN multipoles while closed skips it at both N and 2N.
    assert.ok(
      closedSetup < openSetup - 1000 * shells,
      `shells=${shells}: expected closedSetup (${closedSetup}) << openSetup (${openSetup})`,
    );

    // Non-surface interior/exterior queries and classify surface/edge/vertex hits allocate zero arrays.
    const nonSurfaceAllocs: number = countArrayElements(() => {
      assert.equal(closedQuery([0.1, -0.2, 0.15]).winding, 1);
      assert.equal(closedQuery([0.9, 0.9, 0.9]).winding, 0);
      assert.equal(closedQuery([10, 0, 0]).winding, 0);
      assert.deepEqual(classifyQuery([1, 0, 0]), { surface: true, inside: false });
      const insideClass = classifyQuery([0.1, -0.2, 0.15]);
      assert.deepEqual([insideClass.surface, insideClass.inside], [false, true]);
    });
    assert.equal(nonSurfaceAllocs, 0);

    // Malformed query fails cleanly without corrupting subsequent valid lookups.
    assert.throws(() => closedQuery([0, 0]), /XYZ coordinates/);
    assert.equal(closedQuery([0.1, -0.2, 0.15]).winding, 1);

    // Counterexample that failed before decoupling `ensureFwn()` from `mesh.positions`:
    // mutating caller positions BEFORE the first lazy surface query must not corrupt lazy FWN.
    const freshSurfaceRef = createMeshWindingQuery(mesh([...raw.positions], [...raw.indices]))([1, 0, 0]);
    closedShell.positions.fill(0);
    const firstSurfaceAllocs: number = countArrayElements(() => {
      const afterMutate = closedQuery([1, 0, 0]);
      assert.deepEqual(afterMutate, freshSurfaceRef);
      assert.equal(afterMutate.surface, true);
      assert.equal(afterMutate.inside, false);
      assert.ok(afterMutate.winding > 0.1 && afterMutate.winding < 0.9);
    });
    assert.ok(firstSurfaceAllocs > 0);
    const repeatSurfaceAllocs: number = countArrayElements(() => {
      assert.deepEqual(closedQuery([1, 0, 0]), freshSurfaceRef);
    });
    assert.equal(repeatSurfaceAllocs, 0);

    // Degenerate (duplicate-vertex & collinear zero-area), split-seam unindexed, and reordered
    // inputs preserve identical answers and lazy closed-shell behavior.
    const midCollinearIdx: number = raw.positions.length / 3;
    const degPositions: number[] = [
      ...raw.positions,
      0.5 * (raw.positions[0]! + raw.positions[3]!),
      0.5 * (raw.positions[1]! + raw.positions[4]!),
      0.5 * (raw.positions[2]! + raw.positions[5]!),
    ];
    const degIndices: number[] = [
      ...raw.indices,
      0, 0, 1,
      0, 1, midCollinearIdx,
    ];
    const degQuery = createMeshWindingQuery(mesh(degPositions, degIndices));
    assert.equal(
      countArrayElements(() => {
        assert.equal(degQuery([0.1, -0.2, 0.15]).winding, 1);
        assert.equal(degQuery([0.9, 0.9, 0.9]).winding, 0);
      }),
      0,
    );
    const reorderedIndices: number[] = [];
    for (let t: number = raw.indices.length - 3; t >= 0; t -= 3) {
      reorderedIndices.push(raw.indices[t]!, raw.indices[t + 1]!, raw.indices[t + 2]!);
    }
    const splitPositions: number[] = [];
    for (const idx of reorderedIndices) {
      splitPositions.push(
        raw.positions[3 * idx]!,
        raw.positions[3 * idx + 1]!,
        raw.positions[3 * idx + 2]!,
      );
    }
    const splitQuery = createMeshWindingQuery(mesh(splitPositions, null));
    for (const pt of [[0.1, -0.2, 0.15], [0.9, 0.9, 0.9]] as const) {
      const a = degQuery(pt);
      const b = splitQuery(pt);
      assert.deepEqual(a, b);
    }
    const degSurf = degQuery([1, 0, 0]);
    const splitSurf = splitQuery([1, 0, 0]);
    assert.equal(degSurf.surface, true);
    assert.equal(splitSurf.surface, true);
    assert.equal(degSurf.inside, false);
    assert.equal(splitSurf.inside, false);
    assert.ok(Math.abs(degSurf.winding - splitSurf.winding) < 2e-3);
  }
  // N -> 2N setup allocation stays linear (<= 2.2x).
  assert.ok(
    closedSetupCounts[1]! <= 2.2 * closedSetupCounts[0]!,
    `expected linear setup scaling N=${closedSetupCounts[0]}, 2N=${closedSetupCounts[1]}`,
  );

  // 2. Edit and undo parity: cold -> edited shift -> restored undo matches cold bit-for-bit.
  const baseRaw = buildCluster(1, 0);
  const editedRaw = buildCluster(1, 3);
  const coldQ = createMeshWindingQuery(mesh([...baseRaw.positions], [...baseRaw.indices]));
  const editedQ = createMeshWindingQuery(mesh([...editedRaw.positions], [...editedRaw.indices]));
  const undoneQ = createMeshWindingQuery(mesh([...baseRaw.positions], [...baseRaw.indices]));
  assert.equal(coldQ([0.2, 0, 0]).winding, 1);
  assert.equal(editedQ([0.2, 0, 0]).winding, 0);
  assert.equal(editedQ([3.2, 0, 0]).winding, 1);
  assert.deepEqual(undoneQ([0.2, 0, 0]), coldQ([0.2, 0, 0]));
  assert.deepEqual(undoneQ([1, 0, 0]), coldQ([1, 0, 0]));

  // 3. Exact edge/vertex hits, flat triangles, and closest-hit ordinal ties on closed & open shells.
  const pairPositions: number[] = [
    1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1,
    4, 0, 0, 2, 0, 0, 3, 1, 0, 3, -1, 0, 3, 0, 1, 3, 0, -1,
  ];
  const baseOctIndices: readonly number[] = [
    2, 4, 0, 2, 1, 4, 2, 5, 1, 2, 0, 5, 3, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0,
  ];
  const pairIndices: number[] = [
    ...baseOctIndices,
    ...baseOctIndices.map((idx: number): number => idx + 6),
    0, 1, 1,
  ];
  const signedPair = createSignedMeshQuery(mesh(pairPositions, pairIndices));
  assert.deepEqual(signedPair.flat, [16]);
  // Seed from right octahedron, then query exact midpoint tie (1.5, 0, 0): earliest ordinal (left) must win.
  signedPair([4.5, 0, 0]);
  const tieHit = signedPair([1.5, 0, 0]);
  assert.equal(tieHit.feature, "vertex");
  assert.ok(Math.abs(tieHit.distance - 0.5) <= 1e-12);
  assert.ok(Math.abs(tieHit.point[0]! - 1) <= 1e-12);
  assert.ok(tieHit.triangle < 8);
  // Exact edge midpoint hit on closed cube shell (winding surface = true, signed distance = 0).
  const cubeWind = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES));
  const edgeWind = cubeWind([0.5, 0, 0]);
  assert.deepEqual([edgeWind.surface, edgeWind.inside], [true, false]);
  const cubeSigned = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
  const edgeSigned = cubeSigned([0.5, 0, 0]);
  assert.equal(edgeSigned.feature, "edge");
  assert.equal(edgeSigned.distance, 0);
});

test("retains one winding snapshot through interior, surface, edit and undo probes", () => {
  for (const count of [4, 8]) {
    const indices = Array.from({ length: count }, (_, i) => CUBE_INDICES.map((v) => v + 8 * i)).flat();
    const positions = Array.from({ length: count }, (_, i) =>
      CUBE.map((v, k) => k % 3 ? v : v + 4 * i)).flat();
    let reads = 0;
    const counted = new Proxy(positions, {
      get(values, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(values, key, receiver);
      },
    });
    const original = createMeshWindingQuery(mesh(counted, indices));
    // One pass for the coordinate scale and three coordinates for each indexed corner.
    const perBuild = positions.length + 3 * indices.length;
    assert.equal(reads, perBuild);
    for (const shift of [0, 2, 0]) {
      for (let v = 0; v < 24; v += 3) positions[v] = CUBE[v]! + shift;
      reads = 0;
      const read = shift ? createMeshWindingQuery(mesh(counted, indices)) : original;
      const fresh = createMeshWindingQuery(mesh(positions, indices));
      for (const point of [[0.5, 0.5, 0.5], [shift, 0.5, 0.5], [4.5, 0.5, 0.5], [-1, 0, 0]]) {
        assert.deepEqual(read(point), fresh(point));
        assert.deepEqual(read(point), fresh(point));
      }
      assert.equal(read([0.5, 0.5, 0.5]).inside, shift === 0);
      assert.equal(original([0.5, 0.5, 0.5]).winding, 1);
      assert.equal(reads, shift ? perBuild : 0);
    }
  }
});
