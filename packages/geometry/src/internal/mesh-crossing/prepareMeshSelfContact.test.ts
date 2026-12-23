import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieMeshSelfContact,
} from "@automovie/interface";

import { prepareMeshSelfContact } from "./prepareMeshSelfContact";

/** A flat strip of `n` by `m` unit-square cells, two triangles each, in the XZ plane at y = 0, normals +Y. */
function strip(n: number, m: number, cell: number): IAutoMovieMesh {
  const positions: number[] = [];
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= m; ++j) positions.push(i * cell, 0, j * cell);
  const indices: number[] = [];
  const at = (i: number, j: number): number => i * (m + 1) + j;
  for (let i: number = 0; i < n; ++i)
    for (let j: number = 0; j < m; ++j)
      indices.push(
        at(i, j),
        at(i, j + 1),
        at(i + 1, j),
        at(i + 1, j),
        at(i, j + 1),
        at(i + 1, j + 1),
      );
  return { positions, indices, normals: null, uvs: null, skin: null };
}

/**
 * Fold the strip about the line x = `hinge`, y = 0 by `degrees`: the part past
 * the hinge turns about the Z axis. With `sink`, the folded part farther than
 * 2 cm from the hinge also drops by `sink` per metre beyond it, so a fold that
 * ends above the first part bends down through it, as a collapsing skin does.
 */
function fold(
  positions: readonly number[],
  hinge: number,
  degrees: number,
  sink: number = 0,
): number[] {
  const angle: number = (degrees * Math.PI) / 180;
  const out: number[] = positions.slice();
  for (let v: number = 0; v < positions.length; v += 3) {
    const x: number = positions[v]! - hinge;
    if (x <= 0) continue;
    out[v] = hinge + x * Math.cos(angle);
    out[v + 1] = x * Math.sin(angle) - sink * Math.max(0, x - 0.02);
  }
  return out;
}

function area(positions: readonly number[], indices: readonly number[], triangle: number): number {
  const p = (k: number): number[] => {
    const v: number = 3 * indices[3 * triangle + k]!;
    return [positions[v]!, positions[v + 1]!, positions[v + 2]!];
  };
  const [a, b, c] = [p(0), p(1), p(2)];
  const u: number[] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const w: number[] = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
  return (
    Math.hypot(
      u[1]! * w[2]! - u[2]! * w[1]!,
      u[2]! * w[0]! - u[0]! * w[2]!,
      u[0]! * w[1]! - u[1]! * w[0]!,
    ) / 2
  );
}

describe("prepareMeshSelfContact", () => {
  it("exposes the rest welds once without giving the observer control of adjacency", (): void => {
    const mesh: IAutoMovieMesh = {
      ...strip(1, 1, 1),
      positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 1, 1, -1, 1, 1, 1],
      indices: [0, 1, 2, 3, 4, 5],
    };
    let reads: number = 0;
    const measure: ReturnType<typeof prepareMeshSelfContact> = prepareMeshSelfContact(
      mesh,
      (vertices: readonly number[]): void => {
        ++reads;
        assert.deepEqual(vertices, [0, 1, 2, 0, 3, 4]);
        (vertices as number[])[3] = 5;
      },
    );
    const posed: number[] = mesh.positions.slice();
    posed[9] = 0.5;
    posed[10] = 0.5;
    posed[11] = -1;
    posed[12] = 0.75;
    assert.equal(prepareMeshSelfContact({ ...mesh, positions: posed })(posed).crossings.length, 1);
    assert.deepEqual(measure(posed).crossings, []);
    assert.deepEqual(measure(mesh.positions).crossings, []);
    assert.equal(reads, 1);
  });

  it("streams facing pairs once without retaining them", (): void => {
    const positions: number[] = [];
    for (let i: number = 0; i < 32; ++i) {
      const z: number = i * 0.00001;
      positions.push(0, 0, z, i % 2, (i + 1) % 2, z, (i + 1) % 2, i % 2, z);
    }
    const measure: ReturnType<typeof prepareMeshSelfContact> =
      prepareMeshSelfContact({ positions, indices: null, normals: null, uvs: null, skin: null });
    const seen: Set<number> = new Set();
    const streamed: IAutoMovieMeshSelfContact = measure(positions, {
      margin: 0.001,
      onFacing: (a: number, b: number, distance: number): void => {
        assert.ok(a < b && (b - a) % 2 === 1);
        assert.ok(Math.abs(distance - (b - a) * 0.00001) < 1e-15);
        const pair: number = 32 * a + b;
        assert.ok(!seen.has(pair));
        seen.add(pair);
      },
    });
    assert.equal(seen.size, 256);
    assert.deepEqual(streamed, { crossings: [], facing: [] });
    assert.equal(measure(positions, { margin: 0.001 }).facing.length, 256);
  });

  it("bounds coordinate reads for equally oriented layers inside the margin", (): void => {
    const layers: number = 32;
    const positions: number[] = [];
    for (let i: number = 0; i < layers; ++i) {
      const z: number = i * 0.00001;
      positions.push(0, 0, z, 1, 0, z, 0, 1, z);
    }
    const measure: ReturnType<typeof prepareMeshSelfContact> =
      prepareMeshSelfContact({ positions, indices: null, normals: null, uvs: null, skin: null });
    for (const direction of [1, -1]) {
      let reads: number = 0;
      const posed: number[] = new Array<number>(positions.length);
      positions.forEach((value: number, index: number): void => {
        Object.defineProperty(posed, index, {
          get(): number {
            ++reads;
            return index % 3 === 2 ? direction * value : value;
          },
        });
      });
      assert.deepEqual(measure(posed, { margin: 0.001 }), {
        crossings: [],
        facing: [],
      });
      assert.ok(reads <= 2 * positions.length, `${reads} coordinate reads`);
    }
  });

  it("keeps coplanar overlap inside the facing search margin", (): void => {
    function layers(z: number): number[] {
      return [
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        0.1, 0.1, z, 0.3, 0.1, z, 0.1, 0.3, z,
      ];
    }
    const measure: ReturnType<typeof prepareMeshSelfContact> =
      prepareMeshSelfContact({
        positions: layers(1),
        indices: null,
        normals: null,
        uvs: null,
        skin: null,
      });
    assert.deepEqual(measure(layers(0.5e-9), { margin: 0.001 }).crossings, [
      { triangle: 0, other: 1, coplanar: true },
    ]);
    assert.deepEqual(measure(layers(2e-9), { margin: 0.001 }).crossings, []);
  });

  it("finds a known crossing pair, whose triangles hold the known area", () => {
    // A unit right triangle pierced through its interior by a vertical blade.
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.2, 0.2, -1, 0.2, 0.2, 1, 0.3, 0.2, 1],
      indices: [0, 1, 2, 3, 4, 5],
      normals: null,
      uvs: null,
      skin: null,
    };
    const contact: IAutoMovieMeshSelfContact = prepareMeshSelfContact(mesh)(mesh.positions);
    assert.deepStrictEqual(contact.crossings, [{ triangle: 0, other: 1, coplanar: false }]);
    const crossed: number = contact.crossings.reduce(
      (sum, c) => sum + area(mesh.positions, mesh.indices!, c.triangle) + area(mesh.positions, mesh.indices!, c.other),
      0,
    );
    // Half of the unit square plus half of a 0.1 by 2 blade.
    assert.ok(nclose(crossed, 0.5 + 0.1, 1e-12));
  });

  it("skips pairs sharing a vertex, a physical vertex or a welded position, and keeps distinct sources", () => {
    // The blade shares the first triangle's corner at the origin through a duplicate vertex 3.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0.2, 0.2, -1, 0.2, 0.2, 1];
    const shared: IAutoMovieMesh = {
      positions,
      indices: [0, 1, 2, 0, 4, 5],
      normals: null,
      uvs: null,
      skin: null,
    };
    const duplicate: IAutoMovieMesh = { ...shared, indices: [0, 1, 2, 3, 4, 5] };
    const declare = (same: boolean): IAutoMovieMeshPhysicalVertices => ({
      sources: [
        { domain: "test", id: 0 },
        { domain: "test", id: same ? 0 : 1 },
      ],
      vertices: [0, null, null, 1, null, null],
    });
    for (const [label, mesh] of [
      ["shared index", shared],
      ["welded position", duplicate],
      ["one physical source", { ...duplicate, physicalVertices: declare(true) }],
    ] as const)
      assert.deepStrictEqual(prepareMeshSelfContact(mesh)(positions).crossings, [], label);
    assert.deepStrictEqual(
      prepareMeshSelfContact({ ...duplicate, physicalVertices: declare(false) })(positions).crossings,
      [{ triangle: 0, other: 1, coplanar: false }],
      "distinct physical sources",
    );
  });

  it("reports a face that is listed twice, whichever way round", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    for (const again of [[0, 1, 2], [2, 1, 0]])
      assert.deepStrictEqual(
        prepareMeshSelfContact({
          positions, indices: [0, 1, 2, ...again], normals: null, uvs: null, skin: null,
        })(positions).crossings,
        [{ triangle: 0, other: 1, coplanar: true }],
      );
  });

  it("reports nothing on a contact-free surface", () => {
    const mesh: IAutoMovieMesh = strip(12, 4, 0.01);
    const measure = prepareMeshSelfContact(mesh);
    for (const degrees of [0, 45, 90, 150]) {
      const contact: IAutoMovieMeshSelfContact = measure(fold(mesh.positions, 0.06, degrees), {
        margin: 0.001,
      });
      assert.deepStrictEqual(contact, { crossings: [], facing: [] }, `${degrees} degrees`);
    }
  });

  it("finds a strip folded through itself, refitted as when built on the posed surface", () => {
    const mesh: IAutoMovieMesh = strip(12, 4, 0.01);
    // 170 degrees leaves the fold 0.17 m per metre above the first part; the
    // sink of 0.5 brings it through y = 0 about 3 cm from the hinge.
    const posed: number[] = fold(mesh.positions, 0.06, 170, 0.5);
    const refitted: IAutoMovieMeshSelfContact = prepareMeshSelfContact(mesh)(posed, { margin: 0.002 });
    const rebuilt: IAutoMovieMeshSelfContact = prepareMeshSelfContact({ ...mesh, positions: posed })(posed, {
      margin: 0.002,
    });
    assert.ok(refitted.crossings.length > 0);
    assert.deepStrictEqual(refitted.crossings, rebuilt.crossings);
    assert.deepStrictEqual(
      refitted.facing.map((f) => [f.triangle, f.other]),
      rebuilt.facing.map((f) => [f.triangle, f.other]),
    );
    refitted.facing.forEach((f, k) => assert.ok(nclose(f.distance, rebuilt.facing[k]!.distance, 1e-15)));
    // Every crossing pair joins a cell before the hinge with one past it.
    const hingeCells: number = 6 * 4 * 2;
    for (const c of refitted.crossings) assert.ok(c.triangle < hingeCells && c.other >= hingeCells);
  });

  it("reports facing sheets within the reach with their gap, and sheets facing alike never", () => {
    const sheet: IAutoMovieMesh = strip(3, 3, 0.01);
    const count: number = sheet.positions.length / 3;
    // A second sheet 0.5 mm above, wound the other way so its normal points down at the first.
    const facingDown: IAutoMovieMesh = {
      positions: [
        ...sheet.positions,
        ...sheet.positions.map((value, k) => (k % 3 === 1 ? 0.0005 : value)),
      ],
      indices: [
        ...sheet.indices!,
        ...sheet.indices!.map((_, k, all) => count + all[k - (k % 3) + [0, 2, 1][k % 3]!]!),
      ],
      normals: null,
      uvs: null,
      skin: null,
    };
    const facing = prepareMeshSelfContact(facingDown)(facingDown.positions, { margin: 0.001 }).facing;
    assert.ok(facing.length > 0);
    for (const f of facing) assert.ok(nclose(f.distance, 0.0005, 1e-12));
    assert.deepStrictEqual(
      prepareMeshSelfContact(facingDown)(facingDown.positions, { margin: 0.0004 }).facing,
      [],
      "beyond the reach",
    );
    const alike: IAutoMovieMesh = {
      ...facingDown,
      indices: [...sheet.indices!, ...sheet.indices!.map((v) => count + v)],
    };
    assert.deepStrictEqual(
      prepareMeshSelfContact(alike)(alike.positions, { margin: 0.001 }).facing,
      [],
      "facing alike",
    );
  });

  it("refuses another vertex count, an interior tolerance outside [0, 0.5) and a negative margin", () => {
    const mesh: IAutoMovieMesh = strip(2, 2, 0.01);
    const measure = prepareMeshSelfContact(mesh);
    assert.ok(throwsError(() => measure(mesh.positions.slice(3)), "vertex count"));
    assert.ok(throwsError(() => measure(mesh.positions, { interiorTolerance: 0.5 }), "tolerance"));
    assert.ok(throwsError(() => measure(mesh.positions, { margin: -1e-3 }), "margin"));
  });

  it("measures crossings and facing pairs on dense 32k-triangle overlapping tori", () => {
    const nu: number = 90;
    const nv: number = 90;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let copy: number = 0; copy < 2; ++copy) {
      const base: number = positions.length / 3;
      const shiftX: number = copy === 0 ? 0 : 0.65;
      const shiftY: number = copy === 0 ? 0 : 0.04;
      for (let i: number = 0; i < nu; ++i) {
        const u: number = (2 * Math.PI * i) / nu;
        const cu: number = Math.cos(u);
        const su: number = Math.sin(u);
        for (let j: number = 0; j < nv; ++j) {
          const v: number = (2 * Math.PI * j) / nv;
          const rad: number = 1 + 0.35 * Math.cos(v);
          positions.push(rad * cu + shiftX, 0.35 * Math.sin(v) + shiftY, rad * su);
        }
      }
      for (let i: number = 0; i < nu; ++i) {
        const ni: number = (i + 1) % nu;
        for (let j: number = 0; j < nv; ++j) {
          const nj: number = (j + 1) % nv;
          const a: number = base + i * nv + j;
          const b: number = base + ni * nv + j;
          const c: number = base + ni * nv + nj;
          const d: number = base + i * nv + nj;
          indices.push(a, c, b, a, d, c);
        }
      }
    }
    const dense: IAutoMovieMesh = { positions, indices, normals: null, uvs: null, skin: null };
    const measure = prepareMeshSelfContact(dense);
    const strict = measure(dense.positions);
    const near = measure(dense.positions, { margin: 0.015 });
    assert.ok(strict.crossings.length > 500);
    assert.equal(strict.facing.length, 0);
    assert.deepStrictEqual(near.crossings, strict.crossings);
    assert.ok(near.facing.length > 0);
  });
});
